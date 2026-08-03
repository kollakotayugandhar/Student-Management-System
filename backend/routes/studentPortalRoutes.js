const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const { getStudentPortalData, submitAssignment } = require("../controllers/studentPortalController");

router.get("/:studentId", protect, getStudentPortalData);
router.post("/:studentId/assignments", protect, submitAssignment);

module.exports = router;
