const FacultyAttendance = require("../models/FacultyAttendance");
const Faculty = require("../models/Faculty");
const { createNotification } = require("../services/notificationService");

// CHECK-IN
exports.checkIn = async (req, res) => {
    try {
        const { facultyId } = req.body;
        const now = new Date();
        const checkInTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        // Check if already checked in today
        const todayAttendance = await FacultyAttendance.findOne({
            faculty: facultyId,
            date: {
                $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
                $lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
            }
        });

        if (todayAttendance && todayAttendance.checkInTime) {
            return res.status(400).json({
                success: false,
                message: "Already checked in today"
            });
        }

        let attendance = todayAttendance;
        if (!attendance) {
            attendance = await FacultyAttendance.create({
                faculty: facultyId,
                date: new Date(),
                checkInTime,
                status: "present"
            });
        } else {
            attendance.checkInTime = checkInTime;
            attendance.status = "present";
            await attendance.save();
        }

        const faculty = await Faculty.findById(facultyId);
        await createNotification({
            facultyId: faculty?._id,
            facultyName: faculty?.fullName || req.user?.name || "",
            title: "Faculty check-in",
            activityType: "Faculty Attendance Check In",
            message: `${faculty?.fullName || req.user?.name || "Faculty"} checked in at ${checkInTime}.`,
            actorRole: req.user?.role || "faculty",
            category: "attendance",
            recipientRole: "admin"
        });

        res.json({
            success: true,
            message: "Check-in successful",
            data: attendance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// CHECK-OUT
exports.checkOut = async (req, res) => {
    try {
        const { facultyId } = req.body;
        const now = new Date();
        const checkOutTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        const attendance = await FacultyAttendance.findOne({
            faculty: facultyId,
            date: {
                $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
                $lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
            }
        });

        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: "No check-in record found for today"
            });
        }

        attendance.checkOutTime = checkOutTime;
        await attendance.save();

        const faculty = await Faculty.findById(facultyId);
        await createNotification({
            facultyId: faculty?._id,
            facultyName: faculty?.fullName || req.user?.name || "",
            title: "Faculty check-out",
            activityType: "Faculty Attendance Check Out",
            message: `${faculty?.fullName || req.user?.name || "Faculty"} checked out at ${checkOutTime}.`,
            actorRole: req.user?.role || "faculty",
            category: "attendance",
            recipientRole: "admin"
        });

        res.json({
            success: true,
            message: "Check-out successful",
            data: attendance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ATTENDANCE REPORT
exports.getAttendanceReport = async (req, res) => {
    try {
        const { facultyId, month, year } = req.query;

        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);

        const records = await FacultyAttendance.find({
            faculty: facultyId,
            date: {
                $gte: startDate,
                $lte: endDate
            }
        }).sort({ date: 1 });

        const present = records.filter(r => r.status === "present").length;
        const absent = records.filter(r => r.status === "absent").length;
        const leave = records.filter(r => r.status === "leave").length;
        const halfDay = records.filter(r => r.status === "half-day").length;

        const attendancePercentage = records.length > 0
            ? ((present + (halfDay * 0.5)) / records.length * 100).toFixed(2)
            : 0;

        res.json({
            success: true,
            data: {
                records,
                summary: {
                    totalDays: records.length,
                    present,
                    absent,
                    leave,
                    halfDay,
                    attendancePercentage
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET DAILY ATTENDANCE
exports.getDailyAttendance = async (req, res) => {
    try {
        const date = new Date(req.query.date || Date.now());
        const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const endDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);

        const records = await FacultyAttendance.find({
            date: {
                $gte: startDate,
                $lt: endDate
            }
        }).populate("faculty", "fullName employeeId department");

        res.json({
            success: true,
            data: records
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = exports;
