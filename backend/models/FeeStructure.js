const mongoose = require("mongoose");

const feeStructureSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120
        },
        department: {
            type: String,
            required: true,
            trim: true
        },
        semester: {
            type: Number,
            required: true,
            min: 1,
            max: 8
        },
        academicYear: {
            type: String,
            required: true,
            trim: true
        },
        amount: {
            type: Number,
            required: true,
            min: 0.01
        },
        dueDate: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            enum: ["active", "archived"],
            default: "active"
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    { timestamps: true }
);

feeStructureSchema.index(
    { name: 1, department: 1, semester: 1, academicYear: 1 },
    { unique: true }
);
feeStructureSchema.index({ department: 1, semester: 1, status: 1 });

module.exports = mongoose.model("FeeStructure", feeStructureSchema);
