const mongoose = require("mongoose");

const electiveSubjectSchema = new mongoose.Schema(
    {
        subjectName: {
            type: String,
            required: true,
            trim: true
        },
        subjectCode: {
            type: String,
            required: true,
            trim: true
        },
        department: {
            type: String,
            required: true,
            trim: true
        },
        semester: {
            type: Number,
            required: true,
            min: 1,
            max: 8
        },
        academicYear: {
            type: String,
            required: true,
            trim: true
        },
        credits: {
            type: Number,
            default: 3
        },
        maxStudents: {
            type: Number,
            default: 60
        },
        enrolledStudents: {
            type: Number,
            default: 0
        },
        status: {
            type: String,
            enum: ["active", "inactive"],
            default: "active"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("ElectiveSubject", electiveSubjectSchema);
