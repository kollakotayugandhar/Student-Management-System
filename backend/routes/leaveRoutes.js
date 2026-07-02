const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const hodMiddleware = require("../middleware/hodMiddleware");
const facultyMiddleware = require("../middleware/facultyMiddleware");

const {
    applyLeave,
    getMyLeaves,
    getPendingLeaves,
    approveLeave,
    rejectLeave,
    getLeaveStats
} = require("../controllers/leaveController");

// Faculty Apply Leave
router.post("/apply", protect, facultyMiddleware, applyLeave);

// Get Faculty's Leave History
router.get("/my-leaves/:facultyId", protect, getMyLeaves);

// Get Leave Stats
router.get("/stats/:facultyId", protect, getLeaveStats);

// HOD Approval Routes
router.get("/pending", protect, hodMiddleware, getPendingLeaves);
router.post("/approve", protect, hodMiddleware, approveLeave);
router.post("/reject", protect, hodMiddleware, rejectLeave);

module.exports = router;
