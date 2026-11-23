const mongoose = require("mongoose");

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

    marks: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },

    grade: String,

    resultStatus: {
        type: String,
        enum: ["Pass", "Fail"],
        default: "Pass"
    }

},{timestamps:true});

resultSchema.index({ studentId: 1, subject: 1, semester: 1 });
resultSchema.index({ faculty: 1, subject: 1 });

resultSchema.pre("validate", function calculateResult() {
    const marks = Number(this.marks) || 0;

    if (marks >= 90) this.grade = "A+";
    else if (marks >= 80) this.grade = "A";
    else if (marks >= 70) this.grade = "B";
    else if (marks >= 60) this.grade = "C";
    else if (marks >= 50) this.grade = "D";
    else this.grade = "F";

    this.resultStatus = marks >= 40 ? "Pass" : "Fail";
});

module.exports =
mongoose.model("Result", resultSchema);
