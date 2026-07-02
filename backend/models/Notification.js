const mongoose = require("mongoose");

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
            enum: ["admin", "student", "faculty", "hod", "language_teacher", "principal", "all"],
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
