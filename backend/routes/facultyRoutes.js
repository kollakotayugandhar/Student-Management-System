const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const hodMiddleware = require("../middleware/hodMiddleware");

const {
    createFaculty,
    getAllFaculty,
    getFacultyById,
    updateFaculty,
    deleteFaculty,
    getFacultyByDepartment,
    getLanguageTeachers
} = require("../controllers/facultyController");

// ==================== ADMIN ONLY ROUTES ====================

// Create faculty (Admin only)
router.post("/", protect, adminOnly, createFaculty);

// Update faculty (Admin only)
router.put("/:id", protect, adminOnly, updateFaculty);

// Delete faculty (Admin only - soft delete)
router.delete("/:id", protect, adminOnly, deleteFaculty);

// ==================== PROTECTED ROUTES ====================

// Get all faculty with filters (Admin, HOD, Faculty can view)
router.get("/", protect, getAllFaculty);

// Get faculty by department (HOD can view their department)
router.get("/department/:department", protect, getFacultyByDepartment);

// Get language teachers
router.get("/list/language-teachers", protect, getLanguageTeachers);

// Get single faculty details
router.get("/:id", protect, getFacultyById);

module.exports = router;
