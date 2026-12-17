const mongoose = require("mongoose");

const examinationSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        subject: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subject",
            required: true
        },
        allocation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SubjectAllocation",
            required: true
        },
        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty",
            required: true
        },
        department: {
            type: String,
            required: true,
            trim: true
        },
        semester: {
            type: Number,
            required: true,
            min: 1
        },
        section: {
            type: String,
            required: true,
            trim: true,
            uppercase: true,
            default: "A"
        },
        academicYear: {
            type: String,
            required: true,
            trim: true
        },
        examDate: {
            type: Date,
            required: true
        },
        maxMarks: {
            type: Number,
            required: true,
            min: 1,
            max: 1000
        },
        status: {
            type: String,
            enum: ["scheduled", "completed", "cancelled"],
            default: "scheduled"
        },
        resultsPublished: {
            type: Boolean,
            default: false
        },
        publishedAt: Date,
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

examinationSchema.index({ faculty: 1, examDate: 1 });
examinationSchema.index({ department: 1, semester: 1, section: 1, examDate: 1 });
examinationSchema.index({ allocation: 1, examDate: 1 });

module.exports = mongoose.model("Examination", examinationSchema);
