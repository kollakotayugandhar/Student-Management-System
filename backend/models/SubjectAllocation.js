const mongoose = require("mongoose");

const subjectAllocationSchema = new mongoose.Schema(
    {
        subject: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subject",
            required: true
        },

        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Faculty",
            required: true
        },

        department: {
            type: String,
            required: true
        },

        semester: {
            type: Number,
            required: true
        },

        section: {
            type: String,
            default: "A"
        },

        className: {
            type: String,
            trim: true,
            default: ""
        },

        assignedStudents: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Student"
            }
        ],

        enrolledStudents: {
            type: Number,
            default: 0
        },

        academicYear: {
            type: String,
            required: true
        },

        status: {
            type: String,
            enum: ["active", "completed", "inactive"],
            default: "active"
        }
    },
    { timestamps: true }
);

subjectAllocationSchema.index({ faculty: 1, semester: 1 });
subjectAllocationSchema.index({ department: 1, semester: 1 });

module.exports = mongoose.model("SubjectAllocation", subjectAllocationSchema);
