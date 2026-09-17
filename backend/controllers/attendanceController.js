const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const SubjectAllocation = require("../models/SubjectAllocation");
const { resolveStudentForUser } = require("../services/studentAccessService");
const { createNotification } = require("../services/notificationService");
const { getFacultyAllowedStudentIds, getFacultyAllocationFilter, getStudentAllocationFilter } = require("../utils/academicAccess");

const isFacultyAccessRole = (role) => ["faculty", "language_teacher", "lab_assistant", "hod", "principal"].includes(role);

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

        if (req.user && isFacultyAccessRole(req.user.role) && resolvedFacultyId) {
            const allowedStudents = getFacultyAllowedStudentIds(
                await SubjectAllocation.find({ faculty: resolvedFacultyId, status: "active" }).lean(),
                resolvedFacultyId
            );

            if (!allowedStudents.includes(String(studentId))) {
                return res.status(403).json({ message: "You are not assigned to this student or subject" });
            }
        }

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
        const userRole = req.user?.role;

        if (studentId) {
            filter.studentId = studentId;
        }

        if (facultyId) {
            filter.faculty = facultyId;
        }

        if (subject) {
            filter.subject = subject;
        }

        if (month) {
            filter.month = month;
        }

        if (year) {
            filter.year = Number(year);
        }

        if (userRole && !["super_admin", "admin", "principal", "accountant"].includes(userRole) && !req.query.studentId && !req.query.facultyId) {
            if (isFacultyAccessRole(userRole)) {
                const facultyIdFromUser = req.user.facultyId || facultyId;
                if (!facultyIdFromUser) {
                    return res.status(403).json({ message: "Faculty identity not found" });
                }

                const allowedStudentIds = getFacultyAllowedStudentIds(
                    await SubjectAllocation.find({ faculty: facultyIdFromUser, status: "active" }).lean(),
                    facultyIdFromUser
                );

                filter.studentId = { $in: allowedStudentIds.length ? allowedStudentIds : [null] };
                filter.faculty = facultyIdFromUser;
            } else {
                const student = await resolveStudentForUser(req.user);
                if (!student) {
                    return res.status(403).json({ message: "Student profile not found" });
                }
                filter.studentId = student._id;
            }
        }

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
