const mongoose = require("mongoose");
const Result = require("../models/Result");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const SubjectAllocation = require("../models/SubjectAllocation");
const Examination = require("../models/Examination");
const { resolveStudentForUser } = require("../services/studentAccessService");
const { createNotification } = require("../services/notificationService");
const { studentMatchesAllocationClass } = require("../services/studentEnrollmentService");
const { getFacultyAllowedStudentIds } = require("../utils/academicAccess");
const { calculateResult } = require("../utils/resultCalculation");
const { getStudentVisibleResultFilter } = require("../utils/resultVisibility");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");

const resultError = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const createResult = async (req, res) => {
    try {
        const { studentId, rollNumber, examId, marks } = req.body;
        if ((!studentId && !rollNumber) || !mongoose.Types.ObjectId.isValid(examId)) {
            throw resultError("A student and valid examination are required", 400);
        }
        if (marks === undefined || marks === null || !Number.isFinite(Number(marks))) {
            throw resultError("Marks are required", 400);
        }

        const examination = await Examination.findById(examId).populate("subject", "subjectName subjectCode");
        if (!examination || examination.status === "cancelled") {
            throw resultError("Active examination not found", 404);
        }
        if (examination.resultsPublished) {
            throw resultError("Marks cannot be changed after results are published", 409);
        }

        const student = studentId
            ? mongoose.Types.ObjectId.isValid(studentId)
                ? await Student.findOne({ _id: studentId, status: "active" })
                : null
            : await Student.findOne({ rollNumber: String(rollNumber).trim(), status: "active" });
        if (!student) throw resultError("Active registered student was not found", 404);

        const allocation = await SubjectAllocation.findOne({
            _id: examination.allocation,
            status: "active",
            assignedStudents: student._id
        });
        if (!allocation || !studentMatchesAllocationClass(student, allocation)) {
            throw resultError("Student is not enrolled in this examination class", 403);
        }

        const role = req.user?.role;
        const isAdministrator = ADMIN_ROLES.includes(role);
        if (!isAdministrator && FACULTY_ROLES.includes(role)) {
            if (!req.user.facultyId || String(req.user.facultyId) !== String(examination.faculty)) {
                throw resultError("You can enter marks only for your assigned examinations", 403);
            }
        } else if (!isAdministrator) {
            throw resultError("Marks entry access denied", 403);
        }

        let calculated;
        try {
            calculated = calculateResult(marks, examination.maxMarks);
        } catch (error) {
            throw resultError(error.message, 400);
        }

        const subjectName = examination.subject?.subjectName || examination.subject?.subjectCode || "Subject";
        const result = await Result.findOneAndUpdate(
            { studentId: student._id, examination: examination._id },
            {
                $set: {
                    studentName: student.name,
                    rollNumber: student.rollNumber,
                    semester: String(student.semester || student.year),
                    branch: student.department || student.course,
                    subject: subjectName,
                    faculty: examination.faculty,
                    allocation: allocation._id,
                    ...calculated,
                    isPublished: false,
                    publishedAt: null
                }
            },
            { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );
        await result.populate([
            { path: "studentId", select: "name rollNumber course year semester section department" },
            { path: "faculty", select: "fullName employeeId" },
            { path: "examination", select: "title examDate maxMarks resultsPublished" }
        ]);

        if (!isAdministrator) {
            const faculty = await Faculty.findById(examination.faculty).select("fullName");
            await createNotification({
                studentId: student._id,
                studentName: student.name,
                facultyId: examination.faculty,
                facultyName: faculty?.fullName || req.user?.name || "",
                title: "Marks submitted",
                activityType: "Marks Submission",
                message: `${faculty?.fullName || req.user?.name || "Faculty"} submitted ${subjectName} marks for ${student.name}.`,
                actorRole: role,
                category: "marks",
                recipientRole: "admin"
            });
        }

        res.status(201).json({ success: true, data: result });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const getResults = async (req, res) => {
    try {
        const { studentId, facultyId, subject, semester, examId } = req.query;
        const role = req.user?.role;
        const filter = {};
        if (subject) filter.subject = subject;
        if (semester) filter.semester = semester;
        if (examId) {
            if (!mongoose.Types.ObjectId.isValid(examId)) throw resultError("Invalid examination ID", 400);
            filter.examination = examId;
        }

        if (role === "student") {
            const student = await resolveStudentForUser(req.user);
            if (!student) throw resultError("Student profile not found", 404);
            if (studentId && String(studentId) !== String(student._id)) {
                throw resultError("You can view only your own results", 403);
            }
            Object.assign(filter, getStudentVisibleResultFilter(student._id));
        } else if (FACULTY_ROLES.includes(role)) {
            if (!req.user.facultyId || (facultyId && String(facultyId) !== String(req.user.facultyId))) {
                throw resultError("You can view only your own faculty results", 403);
            }
            const allocations = await SubjectAllocation.find({ faculty: req.user.facultyId, status: "active" }).lean();
            const allowedStudentIds = getFacultyAllowedStudentIds(allocations, req.user.facultyId);
            if (studentId && !allowedStudentIds.includes(String(studentId))) {
                throw resultError("You are not assigned to this student", 403);
            }
            filter.faculty = req.user.facultyId;
            filter.studentId = studentId || { $in: allowedStudentIds.length ? allowedStudentIds : [null] };
        } else if (!ADMIN_ROLES.includes(role)) {
            throw resultError("Results access denied", 403);
        } else {
            if (studentId) {
                if (!mongoose.Types.ObjectId.isValid(studentId)) throw resultError("Invalid student ID", 400);
                filter.studentId = studentId;
            }
            if (facultyId) {
                if (!mongoose.Types.ObjectId.isValid(facultyId)) throw resultError("Invalid faculty ID", 400);
                filter.faculty = facultyId;
            }
        }

        const results = await Result.find(filter)
            .populate("studentId", "name rollNumber course year semester section department")
            .populate("faculty", "fullName employeeId department")
            .populate("examination", "title examDate maxMarks resultsPublished")
            .sort({ createdAt: -1 });
        res.json(results);
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const publishExamResults = async (req, res) => {
    try {
        const { examId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(examId)) throw resultError("Invalid examination ID", 400);

        const examination = await Examination.findById(examId);
        if (!examination || examination.status === "cancelled") {
            throw resultError("Active examination not found", 404);
        }
        if (examination.resultsPublished) {
            return res.json({ success: true, message: "Results are already published", data: examination });
        }

        const resultCount = await Result.countDocuments({ examination: examination._id });
        if (!resultCount) throw resultError("Enter marks for at least one student before publishing", 400);

        const publishedAt = new Date();
        await Result.updateMany(
            { examination: examination._id },
            { $set: { isPublished: true, publishedAt } }
        );
        examination.resultsPublished = true;
        examination.publishedAt = publishedAt;
        await examination.save();

        res.json({
            success: true,
            message: "Examination results published successfully",
            data: { examinationId: examination._id, publishedCount: resultCount, publishedAt }
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

module.exports = { createResult, getResults, publishExamResults };
