const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");
const { createExamination, getExaminations } = require("../controllers/examinationController");

router.get("/", protect, getExaminations);
router.post("/", protect, roleMiddleware(...ADMIN_ROLES, ...FACULTY_ROLES), createExamination);

module.exports = router;
