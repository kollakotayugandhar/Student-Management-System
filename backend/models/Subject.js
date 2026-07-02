const mongoose = require("mongoose");

const subjectSchema = new mongoose.Schema(
    {
        subjectName: {
            type: String,
            required: true,
            trim: true
        },

        subjectCode: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        credits: {
            type: Number,
            required: true,
            min: 1,
            max: 4
        },

        department: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            enum: ["core", "elective", "language"],
            default: "core"
        },

        language: {
            type: String,
            enum: ["English", "Telugu", "Hindi", "Sanskrit", "French", null],
            default: null
        },

        semester: {
            type: Number,
            required: true,
            min: 1,
            max: 8
        },

        description: String,

        status: {
            type: String,
            enum: ["active", "inactive"],
            default: "active"
        }
    },
    { timestamps: true }
);

subjectSchema.index({ department: 1 });
subjectSchema.index({ semester: 1 });

module.exports = mongoose.model("Subject", subjectSchema);
