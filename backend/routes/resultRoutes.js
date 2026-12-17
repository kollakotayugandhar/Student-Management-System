const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");

const {
    createResult,
    getResults,
    publishExamResults
} = require("../controllers/resultController");

router.post(
    "/",
    protect,
    roleMiddleware(...ADMIN_ROLES, ...FACULTY_ROLES),
    createResult
);
// Result reads are filtered by student, faculty, or administrator identity.
router.get("/", protect, getResults);
router.post(
    "/examinations/:examId/publish",
    protect,
    roleMiddleware(...ADMIN_ROLES),
    publishExamResults
);

module.exports = router;
