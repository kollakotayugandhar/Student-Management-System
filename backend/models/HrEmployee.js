const mongoose = require("mongoose");

const hrEmployeeSchema = new mongoose.Schema(
    {
        employeeName: { type: String, required: true, trim: true },
        designation: { type: String, trim: true },
        department: { type: String, trim: true },
        joiningDate: { type: Date, required: true },
        experienceYears: { type: Number, default: 0 },
        status: { type: String, enum: ["active", "inactive"], default: "active" }
    },
    { timestamps: true }
);

module.exports = mongoose.model("HrEmployee", hrEmployeeSchema);
