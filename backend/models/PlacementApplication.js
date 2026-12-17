const mongoose = require("mongoose");

const placementApplicationSchema = new mongoose.Schema(
    {
        driveId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "PlacementDrive",
            required: true
        },
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },
        status: {
            type: String,
            enum: ["applied", "shortlisted", "rejected", "selected"],
            default: "applied"
        },
        appliedAt: { type: Date, default: Date.now }
    },
    { timestamps: true }
);

placementApplicationSchema.index({ driveId: 1, studentId: 1 }, { unique: true });
placementApplicationSchema.index({ studentId: 1, status: 1 });

module.exports = mongoose.model("PlacementApplication", placementApplicationSchema);
