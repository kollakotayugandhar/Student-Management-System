const mongoose = require("mongoose");

const eventRecordSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        type: { type: String, enum: ["workshop", "seminar", "conference", "hackathon", "event"], default: "event" },
        description: { type: String, trim: true },
        eventDate: { type: Date, required: true },
        venue: { type: String, trim: true },
        registrations: { type: Number, default: 0 },
        status: { type: String, enum: ["upcoming", "ongoing", "completed"], default: "upcoming" }
    },
    { timestamps: true }
);

module.exports = mongoose.model("EventRecord", eventRecordSchema);
