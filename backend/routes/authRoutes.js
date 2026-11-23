const express = require("express");

const router = express.Router();

const {
    getLoginPortals,
    login,
    logout,
    changePassword
} = require("../controllers/authController");
const { registerUser } = require("../controllers/userController");
const protect = require("../middleware/authMiddleware");

router.get("/portals", getLoginPortals);

router.post("/register", registerUser);

router.post("/login", login);
router.post("/login/:portal", login);
router.post("/change-password", protect, changePassword);

router.post("/logout", protect, logout);

module.exports = router;
