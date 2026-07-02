const mongoose = require("mongoose");

const facultySchema = new mongoose.Schema(
    {
        // Reference to User model
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        // Personal Information
        fullName: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        phone: {
            type: String,
            required: true,
            trim: true
        },

        gender: {
            type: String,
            enum: ["Male", "Female", "Other"],
            required: true
        },

        dateOfBirth: {
            type: Date,
            required: true
        },

        address: {
            street: String,
            city: String,
            state: String,
            zipCode: String,
            country: { type: String, default: "India" }
        },

        // Professional Information
        employeeId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        department: {
            type: String,
            required: true,
            trim: true
        },

        designation: {
            type: String,
            required: true,
            trim: true
        },

        subject: {
            type: String,
            required: true,
            trim: true
        },

        qualification: {
            type: String,
            required: true,
            trim: true
        },

        experience: {
            type: Number,
            required: true,
            min: 0
        },

        joiningDate: {
            type: Date,
            required: true
        },

        // Identity Information
        aadhaarNumber: {
            type: String,
            trim: true,
            default: null
        },

        panNumber: {
            type: String,
            trim: true,
            default: null
        },

        // Salary Information
        bankDetails: {
            bankName: String,
            accountNumber: String,
            ifscCode: String,
            accountHolderName: String
        },

        // Profile Photo
        profilePhoto: {
            type: String,
            default: null
        },

        // Faculty Role Type
        facultyRole: {
            type: String,
            enum: ["faculty", "hod", "language_teacher", "lab_assistant", "principal"],
            default: "faculty"
        },

        // Language Teacher Specific
        languageSpecialization: {
            type: String,
            enum: ["English", "Telugu", "Hindi", "Sanskrit", "French", null],
            default: null
        },

        // Status
        status: {
            type: String,
            enum: ["active", "inactive", "on_leave", "suspended"],
            default: "active"
        },

        // Online status
        isOnline: {
            type: Boolean,
            default: false
        },

        // Last login time
        lastLoginAt: {
            type: Date,
            default: null
        },

        // Last logout time
        lastLogoutAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

// Index for frequently queried fields
facultySchema.index({ department: 1 });
facultySchema.index({ facultyRole: 1 });

module.exports = mongoose.model("Faculty", facultySchema);
