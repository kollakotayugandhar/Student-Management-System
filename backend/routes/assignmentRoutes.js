const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");
const {
    createAssignment,
    getAssignmentSubmissions,
    getAssignments,
    reviewAssignmentSubmission,
    submitAssignment
} = require("../controllers/assignmentController");

router.get("/", protect, getAssignments);
router.post("/", protect, roleMiddleware(...ADMIN_ROLES, ...FACULTY_ROLES), createAssignment);
router.post("/:assignmentId/submissions", protect, roleMiddleware("student"), submitAssignment);
router.get(
    "/:assignmentId/submissions",
    protect,
    roleMiddleware(...ADMIN_ROLES, ...FACULTY_ROLES),
    getAssignmentSubmissions
);
router.patch(
    "/:assignmentId/submissions/:submissionId/review",
    protect,
    roleMiddleware(...ADMIN_ROLES, ...FACULTY_ROLES),
    reviewAssignmentSubmission
);

module.exports = router;
