const Notification = require("../models/Notification");

exports.getNotifications = async (req, res) => {
    try {
        const { role, limit = 50, unreadOnly } = req.query;
        const userRole = req.user?.role;
        const recipientRole = role || (userRole === "admin" ? "admin" : userRole);

        const filter = {};
        if (recipientRole && recipientRole !== "all") {
            filter.$or = [
                { recipientRole },
                { recipientRole: "all" }
            ];
        }

        if (unreadOnly === "true") {
            filter.isRead = false;
        }

        const notifications = await Notification.find(filter)
            .populate("studentId", "name rollNumber email")
            .populate("facultyId", "fullName employeeId department facultyRole languageSpecialization")
            .sort({ createdAt: -1 })
            .limit(Number(limit));

        res.json({
            success: true,
            data: notifications
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.markNotificationRead = async (req, res) => {
    try {
        const notification = await Notification.findByIdAndUpdate(
            req.params.id,
            { isRead: true },
            { returnDocument: "after" }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        res.json({
            success: true,
            data: notification
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.markAllNotificationsRead = async (req, res) => {
    try {
        const recipientRole = req.user?.role === "admin" ? "admin" : req.user?.role;

        await Notification.updateMany(
            { recipientRole, isRead: false },
            { isRead: true }
        );

        res.json({
            success: true,
            message: "Notifications marked as read"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
