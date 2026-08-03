const mongoose = require("mongoose");

const libraryBookSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        author: { type: String, required: true, trim: true },
        category: { type: String, trim: true },
        isbn: { type: String, trim: true },
        barcode: { type: String, trim: true },
        qrCode: { type: String, trim: true },
        availableCopies: { type: Number, default: 1 },
        issuedCopies: { type: Number, default: 0 },
        status: { type: String, enum: ["available", "issued", "damaged"], default: "available" }
    },
    { timestamps: true }
);

module.exports = mongoose.model("LibraryBook", libraryBookSchema);
