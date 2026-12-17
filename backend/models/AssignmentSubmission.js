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
        submittedAt: { type: Date, default: Date.now },
        isLate: { type: Boolean, default: false },
        feedback: { type: String, trim: true, default: "" },
        reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        reviewedAt: Date
    },
    { timestamps: true }
);

assignmentSubmissionSchema.index({ studentId: 1, assignmentId: 1 }, { unique: true });
assignmentSubmissionSchema.index({ assignmentId: 1, submittedAt: -1 });

module.exports = mongoose.model("AssignmentSubmission", assignmentSubmissionSchema);