const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

    name: {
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

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ["admin", "student", "faculty", "hod", "language_teacher", "lab_assistant", "principal"],
        default: "student"
    },

    // Faculty reference (if user is a faculty member)
    facultyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Faculty",
        default: null
    },

    // Track last login time
    lastLoginAt: {
        type: Date,
        default: null
    },

    // Track if user is currently online
    isOnline: {
        type: Boolean,
        default: false
    },

    // Account status
    status: {
        type: String,
        enum: ["active", "inactive", "suspended"],
        default: "active"
    },

    // Profile photo path
    profilePhoto: {
        type: String,
        default: null
    }

}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);