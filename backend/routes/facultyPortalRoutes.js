const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const {
    getFacultyDashboard,
    markFacultyAttendance,
    uploadMarks,
    uploadAssignment,
    uploadNotes,
    createExam,
    applyFacultyLeave
} = require("../controllers/facultyPortalController");

router.get("/:facultyId", protect, getFacultyDashboard);
router.post("/:facultyId/attendance", protect, markFacultyAttendance);
router.post("/:facultyId/marks", protect, uploadMarks);
router.post("/:facultyId/assignments", protect, uploadAssignment);
router.post("/:facultyId/notes", protect, uploadNotes);
router.post("/:facultyId/exams", protect, createExam);
router.post("/:facultyId/leave", protect, applyFacultyLeave);

module.exports = router;
