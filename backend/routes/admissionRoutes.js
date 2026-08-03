const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const {
    createAdmissionApplication,
    getAdmissionApplications,
    updateAdmissionApplication
} = require("../controllers/admissionController");

router.post("/apply", protect, createAdmissionApplication);
router.get("/applications", protect, adminOnly, getAdmissionApplications);
router.put("/applications/:id", protect, adminOnly, updateAdmissionApplication);

module.exports = router;
