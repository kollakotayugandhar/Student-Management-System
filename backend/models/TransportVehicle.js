const mongoose = require("mongoose");

const transportVehicleSchema = new mongoose.Schema(
    {
        vehicleNumber: { type: String, required: true, trim: true },
        driverName: { type: String, required: true, trim: true },
        driverPhone: { type: String, trim: true, default: "-" },
        route: { type: String, required: true, trim: true },
        capacity: { type: Number, default: 40 },
        occupied: { type: Number, default: 0 },
        status: { type: String, enum: ["active", "inactive"], default: "active" }
    },
    { timestamps: true }
);

transportVehicleSchema.index({ vehicleNumber: 1 }, { unique: true });

module.exports = mongoose.model("TransportVehicle", transportVehicleSchema);
