const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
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
        activityType: {
            type: String,
            required: true
        },
        message: {
            type: String,
            required: true
        },
        actorRole: {
            type: String,
            default: "system"
        },
        actorUserId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("ActivityLog", activityLogSchema);
