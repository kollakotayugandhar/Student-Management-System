const mongoose = require("mongoose");
const { NOTIFICATION_RECIPIENT_ROLES } = require("../utils/roles");

const notificationSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student"
        },
        studentName: {
            type: String,
            default: "System"
        },
        facultyId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty"
        },
        facultyName: {
            type: String,
            default: ""
        },
        title: {
            type: String,
            default: ""
        },
        activityType: {
            type: String,
            required: true,
            trim: true
        },
        message: {
            type: String,
            required: true
        },
        actorRole: {
            type: String,
            default: "system"
        },
        category: {
            type: String,
            enum: ["system", "auth", "attendance", "marks", "leave", "material", "assignment", "announcement", "placement"],
            default: "system"
        },
        isRead: {
            type: Boolean,
            default: false
        },
        readBy: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }],
        recipientRole: {
            type: String,
            enum: NOTIFICATION_RECIPIENT_ROLES,
            default: "admin"
        },
        recipientUserId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

notificationSchema.index({ recipientUserId: 1, createdAt: -1 });
notificationSchema.index({ studentId: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
