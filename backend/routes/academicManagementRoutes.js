const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const {
    getAcademicOverview,
    createAcademicYear,
    createSemester,
    createRegulation,
    createElectiveSubject,
    createCalendarEntry
} = require("../controllers/academicManagementController");

router.get("/overview", protect, getAcademicOverview);
router.post("/years", protect, adminOnly, createAcademicYear);
router.post("/semesters", protect, adminOnly, createSemester);
router.post("/regulations", protect, adminOnly, createRegulation);
router.post("/electives", protect, adminOnly, createElectiveSubject);
router.post("/calendar", protect, adminOnly, createCalendarEntry);

module.exports = router;
