const mongoose = require("mongoose");

const optionalMatch = (regex) => ({
    validator(value) {
        return !value || regex.test(value);
    }
});

const collegeSettingsSchema = new mongoose.Schema(
    {
        settingsKey: {
            type: String,
            default: "default",
            unique: true,
            immutable: true
        },
        collegeName: {
            type: String,
            required: true,
            trim: true,
            default: "Student Management System",
            maxlength: 140
        },
        logoUrl: {
            type: String,
            trim: true,
            default: ""
        },
        bannerUrl: {
            type: String,
            trim: true,
            default: ""
        },
        motto: {
            type: String,
            trim: true,
            default: "Smart campus operations for every learner.",
            maxlength: 220
        },
        principalName: {
            type: String,
            trim: true,
            default: "",
            maxlength: 120
        },
        address: {
            type: String,
            trim: true,
            default: "",
            maxlength: 500
        },
        phoneNumber: {
            type: String,
            trim: true,
            default: "",
            maxlength: 30
        },
        email: {
            type: String,
            trim: true,
            lowercase: true,
            default: "",
            validate: optionalMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
        },
        website: {
            type: String,
            trim: true,
            default: "",
            validate: optionalMatch(/^https?:\/\/.+/i)
        },
        academicYear: {
            type: String,
            trim: true,
            default: "2026-2027",
            maxlength: 30
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("CollegeSettings", collegeSettingsSchema);
