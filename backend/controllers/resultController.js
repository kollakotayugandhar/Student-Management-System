const Result = require("../models/Result");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const { createNotification } = require("../services/notificationService");

const createResult = async (req, res) => {

    try {

        const {
            studentId,
            studentName,
            semester = "General",
            subject = "General",
            marks,
            facultyId
        } = req.body;

        if (!studentId && !studentName) {
            return res.status(400).json({ message: "Student ID or student name is required" });
        }

        if (marks === undefined || marks === null || Number.isNaN(Number(marks))) {
            return res.status(400).json({ message: "Marks are required" });
        }

        const student = studentId ? await Student.findById(studentId) : null;
        const resolvedFacultyId = facultyId || req.user?.facultyId;
        const faculty = resolvedFacultyId ? await Faculty.findById(resolvedFacultyId) : null;

        const result = await Result.create({
            studentId: student?._id,
            studentName: student?.name || studentName,
            semester,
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

    if (studentId) filter.studentId = studentId;
    if (facultyId) filter.faculty = facultyId;
    if (subject) filter.subject = subject;
    if (semester) filter.semester = semester;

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
