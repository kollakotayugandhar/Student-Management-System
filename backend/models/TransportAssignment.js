const mongoose = require("mongoose");

const transportAssignmentSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true
        },
        vehicleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "TransportVehicle",
            required: true
        },
        pickupPoint: { type: String, trim: true, default: "" },
        status: { type: String, enum: ["active", "ended"], default: "active" },
        assignedAt: { type: Date, default: Date.now },
        endedAt: Date
    },
    { timestamps: true }
);

transportAssignmentSchema.index({ studentId: 1, status: 1 });
transportAssignmentSchema.index({ vehicleId: 1, status: 1 });
transportAssignmentSchema.index(
    { studentId: 1 },
    { unique: true, partialFilterExpression: { status: "active" } }
);

module.exports = mongoose.model("TransportAssignment", transportAssignmentSchema);