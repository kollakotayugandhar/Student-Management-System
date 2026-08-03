const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const Fee = require("../models/Fee");
const TeachingMaterial = require("../models/TeachingMaterial");
const Announcement = require("../models/Announcement");
const Timetable = require("../models/Timetable");
const { buildStudentPortalSummary } = require("../utils/studentPortalHelpers");

exports.getStudentPortalData = async (req, res) => {
    try {
        const studentId = req.params.studentId || req.user?.studentId;
        if (!studentId) {
            return res.status(400).json({ success: false, message: "Student ID is required" });
        }

        const student = await Student.findById(studentId).lean();
        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        const [attendance, results, fee, assignments, announcements, timetable] = await Promise.all([
            Attendance.find({ studentId: student._id }).sort({ createdAt: -1 }).limit(10),
            Result.find({ studentId: student._id }).sort({ createdAt: -1 }).limit(10),
            Fee.findOne({ studentId: student._id }).lean(),
            TeachingMaterial.find({ status: "active" }).sort({ dueDate: 1, createdAt: -1 }).limit(8),
            Announcement.find({ status: "active" }).sort({ createdAt: -1 }).limit(10),
            Timetable.find({ department: student.course || "General", semester: student.year || 1 }).sort({ dayOfWeek: 1, startTime: 1 }).limit(10)
        ]);

        const summary = buildStudentPortalSummary({ student, attendance, fee, results, assignments, announcements });

        res.json({
            success: true,
            data: {
                student,
                summary,
                attendance,
                results,
                fee,
                assignments,
                announcements,
                timetable
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.submitAssignment = async (req, res) => {
    try {
        const studentId = req.params.studentId || req.user?.studentId;
        if (!studentId) {
            return res.status(400).json({ success: false, message: "Student ID is required" });
        }

        const { assignmentId, note } = req.body;
        if (!assignmentId) {
            return res.status(400).json({ success: false, message: "Assignment ID is required" });
        }

        const assignment = await TeachingMaterial.findById(assignmentId);
        if (!assignment) {
            return res.status(404).json({ success: false, message: "Assignment not found" });
        }

        assignment.status = "inactive";
        assignment.description = `${assignment.description || ""}\nSubmitted by student ${studentId}: ${note || "No note"}`;
        await assignment.save();

        res.json({ success: true, message: "Assignment submitted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
