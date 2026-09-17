const express = require("express");

const router = express.Router();

const {
    getLoginPortals,
    register,
    login,
    logout,
    changePassword
} = require("../controllers/authController");
const protect = require("../middleware/authMiddleware");

router.get("/portals", getLoginPortals);

router.post("/register", register);

router.post("/login", login);
router.post("/login/:portal", login);
router.post("/change-password", protect, changePassword);

router.post("/logout", protect, logout);

module.exports = router;
