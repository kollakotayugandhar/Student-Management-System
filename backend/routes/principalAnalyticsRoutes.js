const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { getPrincipalAnalytics } = require("../controllers/principalAnalyticsController");

router.get("/summary", protect, roleMiddleware("super_admin", "admin", "principal"), getPrincipalAnalytics);

module.exports = router;
