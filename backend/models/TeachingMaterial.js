const mongoose = require("mongoose");

const teachingMaterialSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        materialType: {
            type: String,
            enum: ["notes", "assignment"],
            required: true
        },

        language: {
            type: String,
            enum: ["English", "Telugu", "Hindi", "Sanskrit", "French"],
            required: true,
            default: "English"
        },

        subject: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subject"
        },

        allocation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SubjectAllocation"
        },

        subjectName: {
            type: String,
            trim: true,
            default: ""
        },

        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty",
            required: true
        },

        department: {
            type: String,
            trim: true,
            default: ""
        },

        semester: {
            type: Number,
            min: 1,
            max: 8
        },

        section: {
            type: String,
            default: "A"
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        dueDate: Date,

        fileUrl: {
            type: String,
            default: ""
        },

        originalFileName: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: ["active", "archived"],
            default: "active"
        }
    },
    { timestamps: true }
);

teachingMaterialSchema.index({ faculty: 1, materialType: 1, createdAt: -1 });
teachingMaterialSchema.index({ language: 1, department: 1, semester: 1 });
teachingMaterialSchema.index({ allocation: 1, materialType: 1, status: 1 });

module.exports = mongoose.model("TeachingMaterial", teachingMaterialSchema);
