const mongoose = require("mongoose");

const salarySchema = new mongoose.Schema(
    {
        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty",
            required: true,
            unique: true
        },

        basicSalary: {
            type: Number,
            required: true,
            min: 0
        },

        hra: {
            type: Number,
            required: true,
            min: 0
        },

        dearness: {
            type: Number,
            default: 0,
            min: 0
        },

        allowances: {
            type: Number,
            default: 0,
            min: 0
        },

        deductions: {
            type: Number,
            default: 0,
            min: 0
        },

        tax: {
            type: Number,
            default: 0,
            min: 0
        },

        bonus: {
            type: Number,
            default: 0,
            min: 0
        },

        netSalary: {
            type: Number,
            default: 0,
            min: 0
        },

        paymentDate: {
            type: Date,
            required: true
        },

        paymentStatus: {
            type: String,
            enum: ["pending", "processed", "paid"],
            default: "pending"
        },

        bankTransferId: String,

        remarks: String,

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

salarySchema.index({ paymentDate: 1 });

module.exports = mongoose.model("Salary", salarySchema);
