const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const { createNotification } = require("../services/notificationService");

// MARK ATTENDANCE
const markAttendance = async (req, res) => {

    try {

        const {
            studentId,
            status = "Present",
            subject = "General",
            totalClasses,
            attendedClasses,
            month,
            year,
            facultyId,
            allocationId,
            date
        } = req.body;

        if (!studentId) {
            return res.status(400).json({ message: "Student is required" });
        }

        const resolvedFacultyId = facultyId || req.user?.facultyId;
        const student = await Student.findById(studentId);
        const faculty = resolvedFacultyId ? await Faculty.findById(resolvedFacultyId) : null;

        const attendance = await Attendance.create({
            studentId,
            faculty: resolvedFacultyId || undefined,
            allocation: allocationId || undefined,
            subject,
            status,
            totalClasses,
            attendedClasses,
            month,
            year,
            date: date ? new Date(date) : new Date()
        });

        await createNotification({
            studentId: student?._id,
            studentName: student?.name || "Student",
            facultyId: faculty?._id,
            facultyName: faculty?.fullName || req.user?.name || "",
            title: "Attendance submitted",
            activityType: "Attendance Submission",
            message: `${faculty?.fullName || req.user?.name || "Faculty"} submitted ${subject} attendance for ${student?.name || "a student"} as ${attendance.status}.`,
            actorRole: req.user?.role || "system",
            category: "attendance",
            recipientRole: "admin"
        });

        res.json(attendance);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// GET ALL ATTENDANCE
const getAttendance = async (req, res) => {

    try {

        const { studentId, facultyId, subject, month, year } = req.query;
        const filter = {};

        if (studentId) filter.studentId = studentId;
        if (facultyId) filter.faculty = facultyId;
        if (subject) filter.subject = subject;
        if (month) filter.month = month;
        if (year) filter.year = Number(year);

        const data = await Attendance.find(filter)
            .populate("studentId")
            .populate("faculty", "fullName employeeId department")
            .sort({ date: -1 });
        res.json(data);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ATTENDANCE STATS (OPTIONAL)
const getAttendanceStats = async (req, res) => {

    try {

        const data = await Attendance.aggregate([
            {
                $group: {
                    _id: "$studentId",
                    total: { $sum: 1 },
                    present: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "Present"] }, 1, 0]
                        }
                    },
                    absent: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "Absent"] }, 1, 0]
                        }
                    },
                    leave: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "Leave"] }, 1, 0]
                        }
                    }
                }
            }
        ]);

        res.json(data);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    markAttendance,
    getAttendance,
    getAttendanceStats
};
