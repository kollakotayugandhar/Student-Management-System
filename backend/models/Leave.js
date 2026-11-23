const mongoose = require("mongoose");

const leaveSchema = new mongoose.Schema(
    {
        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty"
        },

        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student"
        },

        leaveType: {
            type: String,
            enum: ["sick", "casual", "earned", "maternity", "paternity", "other"],
            required: true
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            required: true
        },

        numberOfDays: {
            type: Number,
            required: true,
            min: 0.5
        },

        reason: {
            type: String,
            required: true
        },

        attachments: [String], // File paths

        status: {
            type: String,
            enum: ["pending", "approved", "rejected", "cancelled"],
            default: "pending"
        },

        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty"
        },

        approvalDate: Date,

        approvalRemarks: String,

        notificationSent: {
            type: Boolean,
            default: false
        }
    },
    { timestamps: true }
);

leaveSchema.index({ faculty: 1, startDate: 1 });
leaveSchema.index({ studentId: 1, startDate: 1 });
leaveSchema.index({ status: 1 });

leaveSchema.pre("validate", function requireRequester() {
    if (!this.faculty && !this.studentId) {
        this.invalidate("faculty", "A faculty or student requester is required");
    }
});

module.exports = mongoose.model("Leave", leaveSchema);
