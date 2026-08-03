const mongoose = require("mongoose");

const alumniProfileSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, trim: true },
        graduationYear: { type: Number, required: true },
        department: { type: String, trim: true },
        currentCompany: { type: String, trim: true },
        designation: { type: String, trim: true },
        status: { type: String, enum: ["active", "inactive"], default: "active" }
    },
    { timestamps: true }
);

module.exports = mongoose.model("AlumniProfile", alumniProfileSchema);
