const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const hodMiddleware = require("../middleware/hodMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");

const {
    createFaculty,
    getAllFaculty,
    getFacultyById,
    updateFaculty,
    deleteFaculty,
    getFacultyByDepartment,
    getLanguageTeachers
} = require("../controllers/facultyController");
const facultyDirectoryAccess = roleMiddleware(...ADMIN_ROLES, ...FACULTY_ROLES);

// ==================== ADMIN ONLY ROUTES ====================

// Create faculty (Admin only)
router.post("/", protect, adminOnly, createFaculty);

// Update faculty (Admin only)
router.put("/:id", protect, adminOnly, updateFaculty);

// Delete faculty (Admin only - soft delete)
router.delete("/:id", protect, adminOnly, deleteFaculty);

// ==================== PROTECTED ROUTES ====================

// Get all faculty with filters (Admin, HOD, Faculty can view)
router.get("/", protect, facultyDirectoryAccess, getAllFaculty);

// Get faculty by department (HOD can view their department)
router.get("/department/:department", protect, facultyDirectoryAccess, getFacultyByDepartment);

// Get language teachers
router.get("/list/language-teachers", protect, facultyDirectoryAccess, getLanguageTeachers);

// Get single faculty details
router.get("/:id", protect, facultyDirectoryAccess, getFacultyById);

module.exports = router;
