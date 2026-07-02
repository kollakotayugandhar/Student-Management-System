const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const protect = require("../middleware/authMiddleware");
const facultyMiddleware = require("../middleware/facultyMiddleware");

const {
    createAnnouncement,
    getAnnouncements,
    getLanguageTeacherDashboard,
    getLanguages,
    getTeachingMaterials,
    uploadTeachingMaterial
} = require("../controllers/languageTeacherController");

const router = express.Router();

const uploadDir = path.join(__dirname, "..", "uploads", "language-materials");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_");
        cb(null, `${Date.now()}-${safeName}`);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

router.get("/languages", protect, getLanguages);
router.get("/dashboard/:facultyId", protect, facultyMiddleware, getLanguageTeacherDashboard);
router.post("/materials", protect, facultyMiddleware, upload.single("file"), uploadTeachingMaterial);
router.get("/materials", protect, getTeachingMaterials);
router.post("/announcements", protect, facultyMiddleware, createAnnouncement);
router.get("/announcements", protect, getAnnouncements);

module.exports = router;
