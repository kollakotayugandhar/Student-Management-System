const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");
const {
    getFacultyDashboard,
    markFacultyAttendance,
    uploadMarks,
    uploadAssignment,
    uploadNotes,
    createExam,
    applyFacultyLeave
} = require("../controllers/facultyPortalController");

const facultyPortalAccess = roleMiddleware(...ADMIN_ROLES, ...FACULTY_ROLES);

router.get("/:facultyId", protect, facultyPortalAccess, getFacultyDashboard);
router.post("/:facultyId/attendance", protect, facultyPortalAccess, markFacultyAttendance);
router.post("/:facultyId/marks", protect, facultyPortalAccess, uploadMarks);
router.post("/:facultyId/assignments", protect, facultyPortalAccess, uploadAssignment);
router.post("/:facultyId/notes", protect, facultyPortalAccess, uploadNotes);
router.post("/:facultyId/exams", protect, facultyPortalAccess, createExam);
router.post("/:facultyId/leave", protect, facultyPortalAccess, applyFacultyLeave);

module.exports = router;
