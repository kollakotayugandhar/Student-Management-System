const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
    createResult,
    getResults
} = require("../controllers/resultController");

router.post(
    "/",
    protect,
    roleMiddleware("admin", "faculty", "language_teacher", "hod", "principal"),
    createResult
);
// allow authenticated users to view results
router.get("/", protect, getResults);

module.exports = router;
