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
        feeStructure: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "FeeStructure"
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
    const totalFees = Math.round((Number(this.totalFees) || 0) * 100) / 100;
    const paidFees = Math.round(Math.max(0, Number(this.paidFees ?? this.paidAmount) || 0) * 100) / 100;

    this.paidFees = paidFees;
    this.pendingFees = Math.max(0, Math.round((totalFees - paidFees) * 100) / 100);
    if (paidFees > totalFees) {
        this.invalidate("paidFees", "Paid fees cannot exceed total fees", paidFees, "max");
    }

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

feeSchema.pre("validate", function calculateBeforeValidate() {
    this.recalculate();
});

module.exports = mongoose.model("Fee", feeSchema);
