const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const facultyMiddleware = require("../middleware/facultyMiddleware");

const {
    addSalary,
    getAllSalaries,
    getFacultySalary,
    updateSalary,
    markAsPaid,
    getSalaryHistory
} = require("../controllers/salaryController");

// Admin Routes
router.post("/", protect, adminOnly, addSalary);
router.get("/", protect, adminOnly, getAllSalaries);
router.put("/:id", protect, adminOnly, updateSalary);
router.post("/:id/mark-paid", protect, adminOnly, markAsPaid);

// Faculty Routes (read-only)
router.get("/my-salary/:facultyId", protect, facultyMiddleware, getFacultySalary);
router.get("/history/:facultyId", protect, facultyMiddleware, getSalaryHistory);

module.exports = router;
