const mongoose = require("mongoose");

const timetableSchema = new mongoose.Schema(
    {
        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty",
            required: true
        },

        subject: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subject",
            required: true
        },

        department: {
            type: String,
            required: true
        },

        semester: {
            type: Number,
            required: true
        },

        section: {
            type: String,
            default: "A"
        },

        dayOfWeek: {
            type: String,
            enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
            required: true
        },

        startTime: {
            type: String, // HH:MM format
            required: true
        },

        endTime: {
            type: String, // HH:MM format
            required: true
        },

        classroom: {
            type: String,
            required: true
        },

        academicYear: {
            type: String,
            required: true
        },

        semester: {
            type: Number,
            required: true
        },

        status: {
            type: String,
            enum: ["active", "completed", "cancelled"],
            default: "active"
        }
    },
    { timestamps: true }
);

timetableSchema.index({ faculty: 1, academicYear: 1 });
timetableSchema.index({ dayOfWeek: 1, startTime: 1 });

module.exports = mongoose.model("Timetable", timetableSchema);
