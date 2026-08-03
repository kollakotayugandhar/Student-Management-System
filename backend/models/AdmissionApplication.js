const mongoose = require("mongoose");

const admissionApplicationSchema = new mongoose.Schema(
    {
        applicantName: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            trim: true
        },
        phone: String,
        course: String,
        academicYear: String,
        documentsVerified: {
            type: Boolean,
            default: false
        },
        status: {
            type: String,
            enum: ["submitted", "approved", "rejected", "payment_pending", "admitted"],
            default: "submitted"
        },
        meritRank: Number,
        seatAllocated: Boolean,
        paymentCompleted: {
            type: Boolean,
            default: false
        },
        remarks: String
    },
    { timestamps: true }
);

module.exports = mongoose.model("AdmissionApplication", admissionApplicationSchema);
