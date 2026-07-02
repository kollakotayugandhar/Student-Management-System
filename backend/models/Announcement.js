const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        message: {
            type: String,
            required: true,
            trim: true
        },

        language: {
            type: String,
            enum: ["English", "Telugu", "Hindi", "Sanskrit", "French", "All"],
            default: "All"
        },

        subject: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subject"
        },

        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty",
            required: true
        },

        department: {
            type: String,
            trim: true,
            default: ""
        },

        semester: {
            type: Number,
            min: 1,
            max: 8
        },

        section: {
            type: String,
            default: "A"
        },

        priority: {
            type: String,
            enum: ["low", "normal", "high"],
            default: "normal"
        },

        audience: {
            type: String,
            enum: ["students", "faculty", "all"],
            default: "students"
        },

        expiresAt: Date,

        status: {
            type: String,
            enum: ["active", "archived"],
            default: "active"
        }
    },
    { timestamps: true }
);

announcementSchema.index({ faculty: 1, createdAt: -1 });
announcementSchema.index({ department: 1, semester: 1, status: 1 });

module.exports = mongoose.model("Announcement", announcementSchema);
