const mongoose = require("mongoose");

const placementDriveSchema = new mongoose.Schema(
    {
        companyName: { type: String, required: true, trim: true },
        role: { type: String, required: true, trim: true },
        driveDate: { type: Date, required: true },
        eligibility: { type: String, trim: true },
        eligibleDepartments: [{ type: String, trim: true }],
        eligibleSemesters: [{ type: Number, min: 1, max: 8 }],
        eligibleCourses: [{ type: String, trim: true }],
        status: { type: String, enum: ["scheduled", "ongoing", "completed"], default: "scheduled" },
        selectedStudents: { type: Number, default: 0 }
    },
    { timestamps: true }
);

module.exports = mongoose.model("PlacementDrive", placementDriveSchema);
