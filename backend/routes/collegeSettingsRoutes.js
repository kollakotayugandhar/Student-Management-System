const express = require("express");
const fs = require("fs");
const multer = require("multer");
const path = require("path");
const {
    getCollegeSettings,
    updateCollegeSettings
} = require("../controllers/collegeSettingsController");
const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { COLLEGE_SETTINGS_MANAGER_ROLES } = require("../utils/roles");

const router = express.Router();

const uploadDirectory = path.join(__dirname, "..", "uploads", "college");
fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDirectory),
    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const safeField = file.fieldname.replace(/[^a-z0-9_-]/gi, "").toLowerCase();
        cb(null, `${safeField}-${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
    }
});

const allowedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (!allowedImageTypes.includes(file.mimetype)) {
            return cb(new Error("Only JPG, PNG, WebP, and GIF images are allowed"));
        }

        cb(null, true);
    }
});

const uploadFields = upload.fields([
    { name: "collegeLogo", maxCount: 1 },
    { name: "collegeBanner", maxCount: 1 },
    { name: "logo", maxCount: 1 },
    { name: "banner", maxCount: 1 }
]);

router.get("/", getCollegeSettings);
router.put(
    "/",
    protect,
    roleMiddleware(...COLLEGE_SETTINGS_MANAGER_ROLES),
    uploadFields,
    updateCollegeSettings
);

module.exports = router;
