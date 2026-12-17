const mongoose = require("mongoose");
const { calculateResult } = require("../utils/resultCalculation");

const resultSchema = new mongoose.Schema({

    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        required: true
    },

    studentName: {
        type: String,
        trim: true
    },

    rollNumber: {
        type: String,
        trim: true
    },

    semester: {
        type: String,
        default: "General"
    },

    branch: {
        type: String,
        trim: true,
        default: "General"
    },

    subject: {
        type: String,
        required: true,
        trim: true,
        default: "General"
    },

    faculty: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Faculty"
    },

    allocation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubjectAllocation"
    },

    examination: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Examination"
    },

    marks: {
        type: Number,
        required: true,
        min: 0,
        max: 1000
    },

    maxMarks: {
        type: Number,
        min: 1,
        max: 1000,
        default: 100
    },

    percentage: {
        type: Number,
        min: 0,
        max: 100,
        default: undefined
    },

    grade: String,

    resultStatus: {
        type: String,
        enum: ["Pass", "Fail"],
        default: "Pass"
    },

    isPublished: {
        type: Boolean,
        default: false
    },

    publishedAt: Date

},{timestamps:true});

resultSchema.index({ studentId: 1, subject: 1, semester: 1 });
resultSchema.index({ faculty: 1, subject: 1 });
resultSchema.index(
    { studentId: 1, examination: 1 },
    { unique: true, partialFilterExpression: { examination: { $type: "objectId" } } }
);

resultSchema.pre("validate", function calculateResultFields() {
    const calculated = calculateResult(this.marks, this.maxMarks);
    this.percentage = calculated.percentage;
    this.grade = calculated.grade;
    this.resultStatus = calculated.resultStatus;
});

module.exports =
mongoose.model("Result", resultSchema);
