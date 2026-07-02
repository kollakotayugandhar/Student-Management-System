const mongoose = require("mongoose");

const facultyAttendanceSchema = new mongoose.Schema(
    {
        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty",
            required: true
        },

        date: {
            type: Date,
            required: true,
            default: Date.now
        },

        checkInTime: {
            type: String, // HH:MM format
            default: null
        },

        checkOutTime: {
            type: String, // HH:MM format
            default: null
        },

        status: {
            type: String,
            enum: ["present", "absent", "leave", "half-day"],
            default: "absent"
        },

        hoursWorked: {
            type: Number,
            default: 0
        },

        remarks: String,

        recordedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

facultyAttendanceSchema.index({ faculty: 1, date: 1 });
facultyAttendanceSchema.index({ date: 1 });

module.exports = mongoose.model("FacultyAttendance", facultyAttendanceSchema);
