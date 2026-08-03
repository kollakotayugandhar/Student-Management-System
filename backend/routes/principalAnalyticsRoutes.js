const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const { getPrincipalAnalytics } = require("../controllers/principalAnalyticsController");

router.get("/summary", protect, getPrincipalAnalytics);

module.exports = router;
