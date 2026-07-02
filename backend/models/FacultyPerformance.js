const mongoose = require("mongoose");

const facultyPerformanceSchema = new mongoose.Schema(
    {
        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty",
            required: true
        },

        academicYear: {
            type: String,
            required: true
        },

        classesScheduled: {
            type: Number,
            default: 0
        },

        classesDelivered: {
            type: Number,
            default: 0
        },

        assignmentsGiven: {
            type: Number,
            default: 0
        },

        assignmentsEvaluated: {
            type: Number,
            default: 0
        },

        attendanceSubmitted: {
            type: Boolean,
            default: false
        },

        marksSubmitted: {
            type: Boolean,
            default: false
        },

        studentFeedbackRating: {
            type: Number,
            min: 0,
            max: 5,
            default: 0
        },

        overallRating: {
            type: Number,
            min: 0,
            max: 5,
            default: 0
        },

        remarks: String,

        evaluatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },

        evaluationDate: Date
    },
    { timestamps: true }
);

facultyPerformanceSchema.index({ faculty: 1, academicYear: 1 });

module.exports = mongoose.model("FacultyPerformance", facultyPerformanceSchema);
