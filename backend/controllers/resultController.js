const Result = require("../models/Result");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const SubjectAllocation = require("../models/SubjectAllocation");
const { resolveStudentForUser } = require("../services/studentAccessService");
const { createNotification } = require("../services/notificationService");
const { getFacultyAllowedStudentIds, getStudentAllocationFilter } = require("../utils/academicAccess");

const isFacultyAccessRole = (role) => ["faculty", "language_teacher", "lab_assistant", "hod", "principal"].includes(role);

const createResult = async (req, res) => {

    try {

        const {
            studentId,
            studentName,
            rollNumber,
            semester = "General",
            branch = "General",
            subject = "General",
            marks,
            facultyId
        } = req.body;

        if (!studentId && !rollNumber && !studentName) {
            return res.status(400).json({ message: "Student ID or roll number is required" });
        }

        if (marks === undefined || marks === null || Number.isNaN(Number(marks))) {
            return res.status(400).json({ message: "Marks are required" });
        }

        const student = studentId
            ? await Student.findById(studentId)
            : rollNumber
                ? await Student.findOne({ rollNumber: String(rollNumber).trim() })
                : null;

        if ((studentId || rollNumber) && !student) {
            return res.status(404).json({ message: "Student with this roll number was not found" });
        }
        const resolvedFacultyId = facultyId || req.user?.facultyId;
        const faculty = resolvedFacultyId ? await Faculty.findById(resolvedFacultyId) : null;

        if (req.user && isFacultyAccessRole(req.user.role) && resolvedFacultyId && student?._id) {
            const allowedStudents = getFacultyAllowedStudentIds(
                await SubjectAllocation.find({ faculty: resolvedFacultyId, status: "active" }).lean(),
                resolvedFacultyId
            );

            if (!allowedStudents.includes(String(student._id))) {
                return res.status(403).json({ message: "You are not assigned to this student or subject" });
            }
        }

        const result = await Result.create({
            studentId: student?._id,
            studentName: student?.name || studentName,
            rollNumber: student?.rollNumber || rollNumber,
            semester,
            branch,
            subject,
            marks: Number(marks),
            faculty: resolvedFacultyId || undefined
        });

        await createNotification({
            studentId: student?._id,
            studentName: student?.name || studentName,
            facultyId: faculty?._id,
            facultyName: faculty?.fullName || req.user?.name || "",
            title: "Marks submitted",
            activityType: "Marks Submission",
            message: `${faculty?.fullName || req.user?.name || "Faculty"} submitted ${subject} marks for ${student?.name || studentName}.`,
            actorRole: req.user?.role || "system",
            category: "marks",
            recipientRole: "admin"
        });

        res.json(result);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

};

const getResults = async (req, res) => {

    const { studentId, facultyId, subject, semester } = req.query;
    const filter = {};
    const userRole = req.user?.role;

    if (studentId) filter.studentId = studentId;
    if (facultyId) filter.faculty = facultyId;
    if (subject) filter.subject = subject;
    if (semester) filter.semester = semester;

    if (userRole && !["super_admin", "admin", "principal"].includes(userRole) && !req.query.studentId && !req.query.facultyId) {
        if (isFacultyAccessRole(userRole)) {
            const facultyIdFromUser = req.user.facultyId || facultyId;
            if (!facultyIdFromUser) {
                return res.status(403).json({ message: "Faculty identity not found" });
            }
            const allowedStudentIds = getFacultyAllowedStudentIds(
                await SubjectAllocation.find({ faculty: facultyIdFromUser, status: "active" }).lean(),
                facultyIdFromUser
            );
            filter.faculty = facultyIdFromUser;
            filter.studentId = { $in: allowedStudentIds.length ? allowedStudentIds : [null] };
        } else {
            const student = await resolveStudentForUser(req.user);
            if (!student) {
                return res.status(403).json({ message: "Student profile not found" });
            }
            filter.studentId = student._id;
        }
    }

    const results = await Result.find(filter)
        .populate("studentId", "name rollNumber course year")
        .populate("faculty", "fullName employeeId department")
        .sort({ createdAt: -1 });

    res.json(results);

};

module.exports = {
    createResult,
    getResults
};
