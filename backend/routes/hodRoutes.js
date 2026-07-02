const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const hodMiddleware = require("../middleware/hodMiddleware");

const {
    getHODDashboard,
    getDepartmentFaculty,
    getDepartmentStudents,
    getDepartmentAttendance,
    getPendingLeaves
} = require("../controllers/hodController");

// HOD Dashboard
router.get("/dashboard/:hodId", protect, hodMiddleware, getHODDashboard);

// Department Management
router.get("/faculty/:department", protect, hodMiddleware, getDepartmentFaculty);
router.get("/students/:department", protect, hodMiddleware, getDepartmentStudents);

// Department Reports
router.get("/attendance", protect, hodMiddleware, getDepartmentAttendance);
router.get("/leaves/pending", protect, hodMiddleware, getPendingLeaves);

module.exports = router;
