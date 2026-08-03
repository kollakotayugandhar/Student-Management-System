const mongoose = require("mongoose");

const academicYearSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        startYear: {
            type: Number,
            required: true
        },
        endYear: {
            type: Number,
            required: true
        },
        status: {
            type: String,
            enum: ["active", "upcoming", "completed"],
            default: "upcoming"
        },
        description: String,
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("AcademicYear", academicYearSchema);
