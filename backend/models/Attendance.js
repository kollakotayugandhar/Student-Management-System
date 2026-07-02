const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({

    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        required: true
    },

    faculty: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Faculty"
    },

    allocation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubjectAllocation"
    },

    subject: {
        type: String,
        trim: true,
        default: "General"
    },

    status: {
        type: String,
        enum: ["Present", "Absent", "Leave"],
        default: "Present"
    },

    totalClasses: {
        type: Number,
        min: 0,
        default: 1
    },

    attendedClasses: {
        type: Number,
        min: 0,
        default: 1
    },

    attendancePercentage: {
        type: Number,
        default: 0
    },

    month: {
        type: String,
        default: () => new Date().toLocaleString("en-US", { month: "long" })
    },

    year: {
        type: Number,
        default: () => new Date().getFullYear()
    },

    date: {
        type: Date,
        default: Date.now
    }

},{timestamps:true});

attendanceSchema.pre("validate", function calculateAttendance(next) {
    const totalClasses = Number(this.totalClasses) || 0;
    const attendedClasses = Number(this.attendedClasses) || 0;

    if (this.status === "Absent" || this.status === "Leave") {
        this.totalClasses = Math.max(totalClasses, 1);
        this.attendedClasses = 0;
    } else if (this.status === "Present" && totalClasses <= 1) {
        this.totalClasses = 1;
        this.attendedClasses = 1;
    } else {
        this.attendedClasses = Math.min(attendedClasses, totalClasses);
    }

    const effectiveTotalClasses = Number(this.totalClasses) || 0;

    this.attendancePercentage = effectiveTotalClasses > 0
        ? Number(((this.attendedClasses / this.totalClasses) * 100).toFixed(2))
        : 0;

    next();
});

attendanceSchema.index({ studentId: 1, subject: 1, date: 1 });
attendanceSchema.index({ faculty: 1, month: 1, year: 1 });

module.exports = mongoose.model("Attendance", attendanceSchema);
