const Timetable = require("../models/Timetable");

// CREATE TIMETABLE ENTRY
exports.createTimetable = async (req, res) => {
    try {
        const timetable = await Timetable.create(req.body);

        res.status(201).json({
            success: true,
            message: "Timetable entry created successfully",
            data: timetable
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET FACULTY TIMETABLE
exports.getFacultyTimetable = async (req, res) => {
    try {
        const { facultyId } = req.params;
        const timetable = await Timetable.find({ faculty: facultyId, status: "active" })
            .populate("subject", "subjectName subjectCode")
            .sort({ dayOfWeek: 1, startTime: 1 });

        res.json({
            success: true,
            data: timetable
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET TIMETABLE BY DEPARTMENT
exports.getTimetableByDepartment = async (req, res) => {
    try {
        const { department, semester } = req.params;
        const timetable = await Timetable.find({
            department,
            semester,
            status: "active"
        }).populate("faculty", "fullName employeeId")
         .populate("subject", "subjectName");

        res.json({
            success: true,
            data: timetable
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE TIMETABLE
exports.updateTimetable = async (req, res) => {
    try {
        const timetable = await Timetable.findByIdAndUpdate(
            req.params.id,
            req.body,
            { returnDocument: "after" }
        );

        if (!timetable) {
            return res.status(404).json({
                success: false,
                message: "Timetable entry not found"
            });
        }

        res.json({
            success: true,
            message: "Timetable updated successfully",
            data: timetable
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// DELETE TIMETABLE
exports.deleteTimetable = async (req, res) => {
    try {
        const timetable = await Timetable.findByIdAndUpdate(
            req.params.id,
            { status: "cancelled" },
            { returnDocument: "after" }
        );

        if (!timetable) {
            return res.status(404).json({
                success: false,
                message: "Timetable entry not found"
            });
        }

        res.json({
            success: true,
            message: "Timetable deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = exports;
