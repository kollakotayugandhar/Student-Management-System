const mongoose = require("mongoose");

const assignmentSubmissionSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },
        assignmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "TeachingMaterial",
            required: true
        },
        note: { type: String, trim: true, default: "" },
        status: { type: String, enum: ["submitted", "reviewed"], default: "submitted" },
        submittedAt: { type: Date, default: Date.now }
    },
    { timestamps: true }
);

assignmentSubmissionSchema.index({ studentId: 1, assignmentId: 1 }, { unique: true });

module.exports = mongoose.model("AssignmentSubmission", assignmentSubmissionSchema);