const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const hodMiddleware = require("../middleware/hodMiddleware");

const {
    createTimetable,
    getMyStudentTimetable,
    getFacultyTimetable,
    getTimetableByDepartment,
    updateTimetable,
    deleteTimetable
} = require("../controllers/timetableController");

// Create Timetable (HOD/Admin)
router.post("/", protect, hodMiddleware, createTimetable);

// Student self-service timetable
router.get("/my", protect, getMyStudentTimetable);

// Get Faculty Timetable
router.get("/faculty/:facultyId", protect, getFacultyTimetable);

// Get Department Timetable
router.get("/department/:department/:semester", protect, getTimetableByDepartment);

// Update/Delete Timetable
router.put("/:id", protect, hodMiddleware, updateTimetable);
router.delete("/:id", protect, hodMiddleware, deleteTimetable);

module.exports = router;
