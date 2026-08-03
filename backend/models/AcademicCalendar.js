const mongoose = require("mongoose");

const academicCalendarSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        type: {
            type: String,
            enum: ["holiday", "event", "vacation", "activity"],
            default: "event"
        },
        academicYear: {
            type: String,
            required: true,
            trim: true
        },
        startDate: {
            type: Date,
            required: true
        },
        endDate: Date,
        description: String
    },
    { timestamps: true }
);

module.exports = mongoose.model("AcademicCalendar", academicCalendarSchema);
