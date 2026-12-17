const Notification = require("../models/Notification");
const { ADMIN_ROLES } = require("../utils/roles");

const getNotificationAccessFilter = (user, requestedRole) => {
    if (ADMIN_ROLES.includes(user?.role) && requestedRole) {
        return { recipientRole: requestedRole };
    }

    if (user?.role === "student") {
        const conditions = [{ recipientRole: "all" }];
        if (user.id) conditions.push({ recipientUserId: user.id });
        if (user.studentId) conditions.push({ studentId: user.studentId });
        return { $or: conditions };
    }

    const recipientRoles = ADMIN_ROLES.includes(user?.role)
        ? [...ADMIN_ROLES, "all"]
        : [user?.role, "all"].filter(Boolean);
    const conditions = [{ recipientRole: { $in: recipientRoles } }];

    if (user?.id) {
        conditions.push({ recipientUserId: user.id });
    }
    return { $or: conditions };
};

exports.getNotifications = async (req, res) => {
    try {
        const { role, limit = 50, unreadOnly } = req.query;
        const filter = getNotificationAccessFilter(req.user, role);

        if (unreadOnly === "true") {
            filter.isRead = { $ne: true };
            if (req.user?.id) {
                filter.readBy = { $ne: req.user.id };
            }
        }

        const notifications = await Notification.find(filter)
            .populate("studentId", "name rollNumber email")
            .populate("facultyId", "fullName employeeId department facultyRole languageSpecialization")
            .sort({ createdAt: -1 })
            .limit(Number(limit));

        const data = notifications.map((notification) => {
            const item = notification.toObject();
            item.isRead = Boolean(
                item.isRead ||
                item.readBy?.some((userId) => String(userId) === String(req.user?.id))
            );
            delete item.readBy;
            return item;
        });

        res.json({
            success: true,
            data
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
            {
                _id: req.params.id,
                ...getNotificationAccessFilter(req.user)
            },
            { $addToSet: { readBy: req.user.id } },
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
        await Notification.updateMany(
            { ...getNotificationAccessFilter(req.user), isRead: false },
            { $addToSet: { readBy: req.user.id } }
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

exports.getNotificationAccessFilter = getNotificationAccessFilter;
