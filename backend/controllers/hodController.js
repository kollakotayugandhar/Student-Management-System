const Faculty = require("../models/Faculty");
const Student = require("../models/Student");
const FacultyAttendance = require("../models/FacultyAttendance");
const Leave = require("../models/Leave");
const Subject = require("../models/Subject");

// GET HOD DASHBOARD
exports.getHODDashboard = async (req, res) => {
    try {
        const { hodId } = req.params;

        // Get HOD details
        const hod = await Faculty.findById(hodId);
        if (!hod) {
            return res.status(404).json({
                success: false,
                message: "HOD not found"
            });
        }

        const department = hod.department;

        // Get department faculty count
        const facultyCount = await Faculty.countDocuments({
            department,
            status: { $ne: "inactive" }
        });

        // Get department student count
        const studentCount = await Student.countDocuments({
            course: department,
            status: "active"
        });

        // Get pending leave requests
        const pendingLeaves = await Leave.countDocuments({
            status: "pending"
        });

        // Get department subjects
        const subjects = await Subject.countDocuments({
            department,
            status: "active"
        });

        res.json({
            success: true,
            data: {
                department,
                totalFaculty: facultyCount,
                totalStudents: studentCount,
                pendingLeaveRequests: pendingLeaves,
                activeSubjects: subjects
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET DEPARTMENT FACULTY
exports.getDepartmentFaculty = async (req, res) => {
    try {
        const { department } = req.params;

        const faculty = await Faculty.find({
            department,
            status: { $ne: "inactive" }
        }).select("-bankDetails");

        res.json({
            success: true,
            data: faculty
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET DEPARTMENT STUDENTS
exports.getDepartmentStudents = async (req, res) => {
    try {
        const { department } = req.params;

        const students = await Student.find({
            course: department,
            status: "active"
        });

        res.json({
            success: true,
            data: students
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET DEPARTMENT ATTENDANCE REPORT
exports.getDepartmentAttendance = async (req, res) => {
    try {
        const { department, month, year } = req.query;

        const faculty = await Faculty.find({ department });
        const facultyIds = faculty.map(f => f._id);

        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);

        const records = await FacultyAttendance.find({
            faculty: { $in: facultyIds },
            date: {
                $gte: startDate,
                $lte: endDate
            }
        }).populate("faculty", "fullName employeeId");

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

// GET PENDING LEAVES
exports.getPendingLeaves = async (req, res) => {
    try {
        const leaves = await Leave.find({ status: "pending" })
            .populate("faculty", "fullName employeeId department");

        res.json({
            success: true,
            data: leaves
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = exports;
