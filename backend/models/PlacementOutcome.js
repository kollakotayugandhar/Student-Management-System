const mongoose = require("mongoose");

const placementOutcomeSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },
        company: { type: String, required: true, trim: true },
        role: { type: String, trim: true, default: "Associate" },
        package: { type: Number, min: 0, required: true },
        status: {
            type: String,
            enum: ["Placed", "Offer Received", "Interview Scheduled"],
            default: "Placed"
        },
        date: { type: Date, required: true }
    },
    { timestamps: true }
);

placementOutcomeSchema.index({ studentId: 1, date: -1 });

module.exports = mongoose.model("PlacementOutcome", placementOutcomeSchema);