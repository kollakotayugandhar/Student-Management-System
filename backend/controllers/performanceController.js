const FacultyPerformance = require("../models/FacultyPerformance");

// CREATE PERFORMANCE RECORD
exports.createPerformance = async (req, res) => {
    try {
        const performance = await FacultyPerformance.create(req.body);

        res.status(201).json({
            success: true,
            message: "Performance record created successfully",
            data: performance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET FACULTY PERFORMANCE
exports.getFacultyPerformance = async (req, res) => {
    try {
        const { facultyId } = req.params;

        const performance = await FacultyPerformance.find({ faculty: facultyId })
            .populate("faculty", "fullName employeeId department")
            .sort({ academicYear: -1 });

        res.json({
            success: true,
            data: performance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET PERFORMANCE BY ACADEMIC YEAR
exports.getPerformanceByYear = async (req, res) => {
    try {
        const { academicYear } = req.params;

        const performance = await FacultyPerformance.find({ academicYear })
            .populate("faculty", "fullName employeeId department designation")
            .sort({ overallRating: -1 });

        res.json({
            success: true,
            data: performance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE PERFORMANCE
exports.updatePerformance = async (req, res) => {
    try {
        const { id } = req.params;

        const performance = await FacultyPerformance.findByIdAndUpdate(
            id,
            req.body,
            { returnDocument: "after" }
        ).populate("faculty", "fullName employeeId department");

        if (!performance) {
            return res.status(404).json({
                success: false,
                message: "Performance record not found"
            });
        }

        res.json({
            success: true,
            message: "Performance updated successfully",
            data: performance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET TOP PERFORMERS
exports.getTopPerformers = async (req, res) => {
    try {
        const { academicYear, limit = 10 } = req.query;

        const topPerformers = await FacultyPerformance.find({ academicYear })
            .populate("faculty", "fullName employeeId department designation")
            .sort({ overallRating: -1 })
            .limit(parseInt(limit));

        res.json({
            success: true,
            data: topPerformers
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = exports;
