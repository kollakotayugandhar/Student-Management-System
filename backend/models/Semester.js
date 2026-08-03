const mongoose = require("mongoose");

const semesterSchema = new mongoose.Schema(
    {
        academicYear: {
            type: String,
            required: true,
            trim: true
        },
        semesterNumber: {
            type: Number,
            required: true,
            min: 1,
            max: 8
        },
        title: {
            type: String,
            required: true,
            trim: true
        },
        startDate: Date,
        endDate: Date,
        status: {
            type: String,
            enum: ["active", "upcoming", "completed"],
            default: "upcoming"
        },
        description: String
    },
    { timestamps: true }
);

module.exports = mongoose.model("Semester", semesterSchema);
