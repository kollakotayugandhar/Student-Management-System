const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const allowRoles = require("../middleware/roleMiddleware");

const {
    markAttendance,
    getAttendanceRoster,
    markBulkAttendance,
    getAttendance,
    getAttendanceStats
} = require("../controllers/attendanceController");

const attendanceStaff = allowRoles("super_admin", "admin", "principal", "hod", "faculty", "language_teacher", "lab_assistant");

router.post("/", protect, attendanceStaff, markAttendance);
router.get("/roster", protect, attendanceStaff, getAttendanceRoster);
router.post("/bulk", protect, attendanceStaff, markBulkAttendance);

// get attendance (authenticated users)
router.get("/", protect, getAttendance);

// stats route (admin only)
router.get("/stats", protect, adminOnly, getAttendanceStats);

module.exports = router;