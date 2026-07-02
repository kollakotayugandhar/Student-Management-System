const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
    {
        amount: {
            type: Number,
            required: true,
            min: 0
        },
        method: {
            type: String,
            default: "Razorpay"
        },
        status: {
            type: String,
            enum: ["Created", "Paid", "Failed"],
            default: "Created"
        },
        receiptNo: String,
        razorpayOrderId: String,
        razorpayPaymentId: String,
        razorpaySignature: String,
        paidAt: Date
    },
    { timestamps: true }
);

const feeSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true,
            unique: true
        },
        totalFees: {
            type: Number,
            required: true,
            min: 0
        },
        paidFees: {
            type: Number,
            default: 0,
            min: 0
        },
        pendingFees: {
            type: Number,
            default: 0,
            min: 0
        },
        dueDate: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            enum: ["Paid", "Partial", "Pending"],
            default: "Pending"
        },
        paymentHistory: [paymentSchema],
        assignedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

feeSchema.methods.recalculate = function recalculate() {
    const totalFees = Number(this.totalFees) || 0;
    const paidFees = Math.min(Number(this.paidFees ?? this.paidAmount) || 0, totalFees);

    this.paidFees = paidFees;
    this.pendingFees = Math.max(0, totalFees - paidFees);

    if (this.pendingFees === 0) {
        this.status = "Paid";
    } else if (paidFees > 0) {
        this.status = "Partial";
    } else {
        this.status = "Pending";
    }
};

feeSchema.virtual("paidAmount").get(function getPaidAmount() {
    return this.paidFees;
});

feeSchema.virtual("pendingAmount").get(function getPendingAmount() {
    return this.pendingFees;
});

feeSchema.set("toJSON", { virtuals: true });
feeSchema.set("toObject", { virtuals: true });

feeSchema.pre("validate", function calculateBeforeValidate(next) {
    this.recalculate();
    next();
});

module.exports = mongoose.model("Fee", feeSchema);
