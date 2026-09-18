const Leave = require("../models/Leave");
const Faculty = require("../models/Faculty");
const { createNotification } = require("../services/notificationService");
const facultyRoles = ["faculty", "language_teacher", "lab_assistant", "hod", "principal"];

// APPLY FOR LEAVE
exports.applyLeave = async (req, res) => {
    try {
        const { facultyId, leaveType, startDate, endDate, reason } = req.body;

        if (facultyRoles.includes(req.user?.role) && String(req.user.facultyId) !== String(facultyId)) {
            return res.status(403).json({ success: false, message: "You can only request leave for your own faculty account" });
        }

        if (!facultyId || !leaveType || !startDate || !endDate || !reason) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided"
            });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);
        const numberOfDays = (end - start) / (1000 * 60 * 60 * 24) + 1;

        const leave = await Leave.create({
            faculty: facultyId,
            leaveType,
            startDate: start,
            endDate: end,
            numberOfDays,
            reason,
            status: "pending"
        });

        const faculty = await Faculty.findById(facultyId);
        const notification = {
            facultyId: faculty?._id,
            facultyName: faculty?.fullName || req.user?.name || "",
            title: "Leave request",
            activityType: "Leave Request",
            message: `${faculty?.fullName || req.user?.name || "Faculty"} requested ${numberOfDays} day(s) of ${leaveType} leave.`,
            actorRole: req.user?.role || "faculty",
            category: "leave",
        };
        await Promise.all([
            createNotification({ ...notification, recipientRole: "hod" }),
            createNotification({ ...notification, recipientRole: "principal" }),
            createNotification({ ...notification, recipientRole: "admin" })
        ]);

        res.status(201).json({
            success: true,
            message: "Leave request submitted successfully",
            data: leave
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET MY LEAVES
exports.getMyLeaves = async (req, res) => {
    try {
        const { facultyId } = req.params;
        if (facultyRoles.includes(req.user?.role) && String(req.user.facultyId) !== String(facultyId)) {
            return res.status(403).json({ success: false, message: "You can only view your own leave requests" });
        }
        const leaves = await Leave.find({ faculty: facultyId })
            .populate("approvedBy", "fullName")
            .sort({ createdAt: -1 });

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

// GET PENDING LEAVE REQUESTS (FOR HOD)
exports.getPendingLeaves = async (req, res) => {
    try {
        const leaves = await Leave.find({ status: "pending" })
            .populate("faculty", "fullName employeeId department")
            .sort({ createdAt: -1 });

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

// APPROVE LEAVE
exports.approveLeave = async (req, res) => {
    try {
        const { leaveId, approverId } = req.body;
        const { remarks } = req.body;

        const leave = await Leave.findByIdAndUpdate(
            leaveId,
            {
                status: "approved",
                approvedBy: approverId,
                approvalDate: new Date(),
                approvalRemarks: remarks,
                notificationSent: true
            },
            { new: true }
        ).populate("faculty", "fullName employeeId");

        if (!leave) {
            return res.status(404).json({
                success: false,
                message: "Leave request not found"
            });
        }

        await createNotification({
            facultyId: leave.faculty?._id,
            facultyName: leave.faculty?.fullName || "",
            title: "Leave approved",
            activityType: "Leave Approved",
            message: `Leave request approved. ${remarks || ""}`.trim(),
            actorRole: req.user?.role || "hod",
            category: "leave",
            recipientRole: "faculty"
        });

        res.json({
            success: true,
            message: "Leave approved successfully",
            data: leave
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// REJECT LEAVE
exports.rejectLeave = async (req, res) => {
    try {
        const { leaveId, approverId, remarks } = req.body;

        const leave = await Leave.findByIdAndUpdate(
            leaveId,
            {
                status: "rejected",
                approvedBy: approverId,
                approvalDate: new Date(),
                approvalRemarks: remarks,
                notificationSent: true
            },
            { new: true }
        ).populate("faculty", "fullName employeeId");

        if (!leave) {
            return res.status(404).json({
                success: false,
                message: "Leave request not found"
            });
        }

        await createNotification({
            facultyId: leave.faculty?._id,
            facultyName: leave.faculty?.fullName || "",
            title: "Leave rejected",
            activityType: "Leave Rejected",
            message: `Leave request rejected. ${remarks || ""}`.trim(),
            actorRole: req.user?.role || "hod",
            category: "leave",
            recipientRole: "faculty"
        });

        res.json({
            success: true,
            message: "Leave rejected successfully",
            data: leave
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET LEAVE STATS
exports.getLeaveStats = async (req, res) => {
    try {
        const { facultyId } = req.params;
        const currentYear = new Date().getFullYear();

        const leaves = await Leave.find({
            faculty: facultyId,
            startDate: {
                $gte: new Date(currentYear, 0, 1)
            }
        });

        const stats = {
            pending: leaves.filter(l => l.status === "pending").length,
            approved: leaves.filter(l => l.status === "approved").length,
            rejected: leaves.filter(l => l.status === "rejected").length,
            cancelled: leaves.filter(l => l.status === "cancelled").length,
            totalDaysUsed: leaves
                .filter(l => l.status === "approved")
                .reduce((sum, l) => sum + l.numberOfDays, 0)
        };

        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = exports;
