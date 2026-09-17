const mongoose = require("mongoose");

const libraryBookSchema = new mongoose.Schema(
    {
        bookId: { type: String, unique: true, trim: true },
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

libraryBookSchema.pre("validate", function assignBookId() {
    if (!this.bookId) {
        this.bookId = `LIB-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}`;
    }
});

module.exports = mongoose.model("LibraryBook", libraryBookSchema);
