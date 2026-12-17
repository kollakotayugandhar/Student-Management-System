const mongoose = require("mongoose");
const AssignmentSubmission = require("../models/AssignmentSubmission");
const Faculty = require("../models/Faculty");
const SubjectAllocation = require("../models/SubjectAllocation");
const TeachingMaterial = require("../models/TeachingMaterial");
const { resolveStudentForUser } = require("../services/studentAccessService");
const { createNotification } = require("../services/notificationService");
const { getStudentAssignments, studentCanAccessAssignment } = require("../services/assignmentService");
const { studentMatchesAllocationClass } = require("../services/studentEnrollmentService");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");
const { parseAssignmentDueDate } = require("../utils/assignmentHelpers");

const assignmentError = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const isAdministrator = (role) => ADMIN_ROLES.includes(role) || role === "principal";
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getFacultyRecord = async (facultyId) => Faculty.findOne(
    mongoose.Types.ObjectId.isValid(facultyId)
        ? { _id: facultyId }
        : { employeeId: String(facultyId || "") }
).select("fullName department status userId");

const assertAssignmentAccess = async (user, assignment) => {
    if (isAdministrator(user?.role)) return;
    if (!FACULTY_ROLES.includes(user?.role) || !user.facultyId) {
        throw assignmentError("Assignment management access denied", 403);
    }

    const faculty = await Faculty.findOne({ _id: user.facultyId, status: "active" })
        .select("department");
    if (!faculty) throw assignmentError("Active faculty profile not found", 403);
    const isHod = user.role === "hod";
    const allowed = isHod
        ? String(faculty.department || "").trim().toLowerCase() === String(assignment.department || "").trim().toLowerCase()
        : String(assignment.faculty) === String(user.facultyId);
    if (!allowed) throw assignmentError("You can manage assignments only for your authorized classes", 403);
};

const getAssignments = async (req, res) => {
    try {
        const role = req.user?.role;
        if (role === "student") {
            const student = await resolveStudentForUser(req.user);
            if (!student || student.status !== "active") {
                throw assignmentError("Active student profile not found", 404);
            }
            return res.json({ success: true, data: await getStudentAssignments(student) });
        }

        const filter = { materialType: "assignment", status: "active" };
        if (isAdministrator(role)) {
            if (req.query.facultyId) {
                const faculty = await getFacultyRecord(req.query.facultyId);
                if (!faculty) throw assignmentError("Faculty not found", 404);
                filter.faculty = faculty._id;
            }
        } else if (FACULTY_ROLES.includes(role)) {
            if (!req.user.facultyId) throw assignmentError("Faculty identity not found", 403);
            if (role === "hod") {
                const faculty = await Faculty.findOne({ _id: req.user.facultyId, status: "active" }).select("department");
                if (!faculty) throw assignmentError("Active HOD profile not found", 403);
                filter.department = new RegExp(`^${escapeRegex(faculty.department)}$`, "i");
            } else {
                filter.faculty = req.user.facultyId;
            }
        } else {
            throw assignmentError("Assignment access denied", 403);
        }

        const assignments = await TeachingMaterial.find(filter)
            .populate("faculty", "fullName employeeId")
            .populate({ path: "allocation", populate: { path: "subject", select: "subjectName subjectCode" } })
            .sort({ dueDate: 1, createdAt: -1 });
        res.json({ success: true, data: assignments });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const createAssignment = async (req, res) => {
    try {
        const role = req.user?.role;
        if (!isAdministrator(role) && !FACULTY_ROLES.includes(role)) {
            throw assignmentError("Assignment creation access denied", 403);
        }

        const title = String(req.body.title || "").trim();
        const description = String(req.body.description || "").trim();
        const { allocationId } = req.body;
        if (!title || title.length > 200 || !mongoose.Types.ObjectId.isValid(allocationId)) {
            throw assignmentError("A title (up to 200 characters) and active class allocation are required", 400);
        }
        if (description.length > 5000) {
            throw assignmentError("Assignment description must be 5000 characters or fewer", 400);
        }

        const dueDate = parseAssignmentDueDate(req.body.dueDate);
        if (req.body.dueDate !== undefined && req.body.dueDate !== null && req.body.dueDate !== "" && !dueDate) {
            throw assignmentError("A valid due date is required", 400);
        }

        const allocation = await SubjectAllocation.findOne({ _id: allocationId, status: "active" })
            .populate("subject", "subjectName subjectCode status")
            .populate("faculty", "fullName employeeId department status");
        if (!allocation || allocation.subject?.status !== "active" || allocation.faculty?.status !== "active") {
            throw assignmentError("Active subject, faculty, and class allocation are required", 404);
        }
        await assertAssignmentAccess(req.user, {
            faculty: allocation.faculty._id,
            department: allocation.department
        });

        const assignment = await TeachingMaterial.create({
            title,
            description,
            dueDate,
            materialType: "assignment",
            language: "English",
            faculty: allocation.faculty._id,
            subject: allocation.subject._id,
            subjectName: allocation.subject.subjectName || allocation.subject.subjectCode || "",
            allocation: allocation._id,
            department: allocation.department,
            semester: allocation.semester,
            section: allocation.section || "A",
            status: "active"
        });

        const targetStudents = await SubjectAllocation.findById(allocation._id)
            .populate({ path: "assignedStudents", match: { status: "active" }, select: "name rollNumber status userId" })
            .then((record) => (record?.assignedStudents || []).filter(
                (student) => studentMatchesAllocationClass(student, allocation)
            ));

        const notificationResults = await Promise.allSettled(targetStudents.map((student) => createNotification({
            studentId: student._id,
            studentName: student.name,
            facultyId: allocation.faculty._id,
            facultyName: allocation.faculty.fullName,
            recipientUserId: student.userId || undefined,
            recipientRole: "student",
            title: "New assignment",
            activityType: "Assignment Created",
            category: "assignment",
            actorRole: role,
            message: `${allocation.faculty.fullName} assigned "${title}" in ${assignment.subjectName}${dueDate ? `, due ${dueDate.toISOString().slice(0, 10)}` : ""}.`
        })));
        const notificationFailures = notificationResults.filter((result) => result.status === "rejected").length;
        if (notificationFailures) {
            console.error(`Assignment ${assignment._id} saved, but ${notificationFailures} student notifications failed.`);
        }

        const populatedAssignment = await TeachingMaterial.findById(assignment._id)
            .populate("faculty", "fullName employeeId")
            .populate({ path: "allocation", populate: { path: "subject", select: "subjectName subjectCode" } });
        const message = notificationFailures
            ? `Assignment created; notification delivery failed for ${notificationFailures} student(s).`
            : targetStudents.length
                ? `Assignment created and ${targetStudents.length} student(s) notified.`
                : "Assignment created; no active students are assigned to this class yet.";
        res.status(201).json({
            success: true,
            message,
            data: {
                assignment: populatedAssignment,
                notifiedCount: targetStudents.length - notificationFailures,
                notificationFailures
            }
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const submitAssignment = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            throw assignmentError("Only students can submit assignments", 403);
        }
        const student = await resolveStudentForUser(req.user);
        if (!student || student.status !== "active") {
            throw assignmentError("Active student profile not found", 404);
        }

        const { assignmentId, note = "" } = req.body;
        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            throw assignmentError("A valid assignment ID is required", 400);
        }
        if (typeof note !== "string" || note.length > 2000) {
            throw assignmentError("Submission note must be 2000 characters or fewer", 400);
        }
        const assignment = await TeachingMaterial.findOne({
            _id: assignmentId,
            materialType: "assignment",
            status: "active"
        });
        if (!assignment) throw assignmentError("Assignment not found", 404);
        if (!await studentCanAccessAssignment(student, assignment)) {
            throw assignmentError("This assignment is not assigned to your class", 403);
        }

        const submittedAt = new Date();
        const isLate = Boolean(assignment.dueDate && submittedAt > assignment.dueDate);
        const submission = await AssignmentSubmission.findOneAndUpdate(
            { studentId: student._id, assignmentId: assignment._id },
            {
                $set: {
                    note: note.trim(),
                    status: "submitted",
                    submittedAt,
                    isLate,
                    feedback: "",
                    reviewedBy: null,
                    reviewedAt: null
                }
            },
            { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );

        res.json({
            success: true,
            message: isLate ? "Assignment submitted late." : "Assignment submitted successfully.",
            data: submission
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const getAssignmentSubmissions = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.assignmentId)) {
            throw assignmentError("Invalid assignment ID", 400);
        }
        const assignment = await TeachingMaterial.findOne({
            _id: req.params.assignmentId,
            materialType: "assignment"
        });
        if (!assignment) throw assignmentError("Assignment not found", 404);
        await assertAssignmentAccess(req.user, assignment);

        const [submissions, allocation] = await Promise.all([
            AssignmentSubmission.find({ assignmentId: assignment._id })
                .populate("studentId", "name rollNumber course year semester section department")
                .populate("reviewedBy", "name")
                .sort({ submittedAt: -1 }),
            assignment.allocation
                ? SubjectAllocation.findOne({ _id: assignment.allocation, status: "active" })
                    .populate({ path: "assignedStudents", match: { status: "active" }, select: "name rollNumber" })
                : null
        ]);
        const expectedSubmissions = allocation
            ? (allocation.assignedStudents || []).length
            : null;
        res.json({
            success: true,
            data: {
                assignment,
                submissions,
                expectedSubmissions,
                pendingSubmissions: expectedSubmissions === null
                    ? null
                    : Math.max(0, expectedSubmissions - submissions.length)
            }
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const reviewAssignmentSubmission = async (req, res) => {
    try {
        const { assignmentId, submissionId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(assignmentId) || !mongoose.Types.ObjectId.isValid(submissionId)) {
            throw assignmentError("Invalid assignment or submission ID", 400);
        }
        const assignment = await TeachingMaterial.findOne({
            _id: assignmentId,
            materialType: "assignment"
        });
        if (!assignment) throw assignmentError("Assignment not found", 404);
        await assertAssignmentAccess(req.user, assignment);

        const feedback = String(req.body.feedback || "").trim();
        if (feedback.length > 2000) throw assignmentError("Feedback must be 2000 characters or fewer", 400);
        const submission = await AssignmentSubmission.findOneAndUpdate(
            { _id: submissionId, assignmentId: assignment._id },
            {
                $set: {
                    status: "reviewed",
                    feedback,
                    reviewedBy: req.user.id,
                    reviewedAt: new Date()
                }
            },
            { returnDocument: "after", runValidators: true }
        ).populate("studentId", "name rollNumber");
        if (!submission) throw assignmentError("Submission not found", 404);
        res.json({ success: true, message: "Submission reviewed.", data: submission });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

module.exports = {
    createAssignment,
    getAssignmentSubmissions,
    getAssignments,
    reviewAssignmentSubmission,
    submitAssignment
};
