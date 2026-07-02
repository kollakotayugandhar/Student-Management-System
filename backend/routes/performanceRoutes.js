const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const {
    createPerformance,
    getFacultyPerformance,
    getPerformanceByYear,
    updatePerformance,
    getTopPerformers
} = require("../controllers/performanceController");

// Create Performance Record (Admin)
router.post("/", protect, adminOnly, createPerformance);

// Get Faculty Performance
router.get("/faculty/:facultyId", protect, getFacultyPerformance);

// Get Performance by Academic Year
router.get("/year/:academicYear", protect, getPerformanceByYear);

// Get Top Performers
router.get("/top-performers", protect, getTopPerformers);

// Update Performance
router.put("/:id", protect, adminOnly, updatePerformance);

module.exports = router;
