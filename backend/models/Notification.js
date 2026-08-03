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
            enum: ["system", "auth", "attendance", "marks", "leave", "material", "announcement"],
            default: "system"
        },
        isRead: {
            type: Boolean,
            default: false
        },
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

module.exports = mongoose.model("Notification", notificationSchema);
