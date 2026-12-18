const mongoose = require("mongoose");
const { USER_ROLES } = require("../utils/roles");

const omitPassword = (_document, value) => {
    delete value.password;
    return value;
};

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

    rollNumber: {
        type: String,
        default: null,
        trim: true,
        index: true
    },

    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        default: null
    },

    password: {
        type: String,
        required: true,
        select: false
    },

    role: {
        type: String,
        enum: USER_ROLES,
        default: "student"
    },

    mustChangePassword: {
        type: Boolean,
        default: false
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

}, {
    timestamps: true,
    toJSON: { transform: omitPassword },
    toObject: { transform: omitPassword }
});

module.exports = mongoose.model("User", userSchema);
