const mongoose = require("mongoose");

const hostelRoomSchema = new mongoose.Schema(
    {
        roomNumber: { type: String, required: true, trim: true },
        roomType: { type: String, enum: ["single", "double", "triple"], default: "double" },
        capacity: { type: Number, default: 2 },
        occupied: { type: Number, default: 0 },
        status: { type: String, enum: ["available", "occupied", "maintenance"], default: "available" },
        hostelFee: { type: Number, default: 0 }
    },
    { timestamps: true }
);

module.exports = mongoose.model("HostelRoom", hostelRoomSchema);
