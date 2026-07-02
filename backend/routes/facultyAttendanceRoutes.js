const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const facultyMiddleware = require("../middleware/facultyMiddleware");

const {
    checkIn,
    checkOut,
    getAttendanceReport,
    getDailyAttendance
} = require("../controllers/facultyAttendanceController");

// Faculty Check-in/Out
router.post("/check-in", protect, facultyMiddleware, checkIn);
router.post("/check-out", protect, facultyMiddleware, checkOut);

// Get Attendance Reports
router.get("/report", protect, getAttendanceReport);
router.get("/daily", protect, adminOnly, getDailyAttendance);

module.exports = router;
