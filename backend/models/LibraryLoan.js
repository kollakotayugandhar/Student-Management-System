const mongoose = require("mongoose");

const libraryLoanSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },
        bookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "LibraryBook",
            required: true
        },
        issuedAt: { type: Date, default: Date.now },
        dueAt: { type: Date, required: true },
        returnedAt: Date,
        status: { type: String, enum: ["issued", "returned", "lost"], default: "issued" }
    },
    { timestamps: true }
);

libraryLoanSchema.index({ studentId:  1, status: 1 });
libraryLoanSchema.index({ bookId: 1, status: 1 });

module.exports = mongoose.model("LibraryLoan", libraryLoanSchema);