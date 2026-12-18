const CollegeSettings = require("../models/CollegeSettings");
const { logActivity } = require("../services/notificationService");

const SETTINGS_KEY = "default";

const editableFields = [
    "collegeName",
    "logoUrl",
    "bannerUrl",
    "motto",
    "principalName",
    "address",
    "phoneNumber",
    "email",
    "website",
    "academicYear"
];

const getOrCreateSettings = () =>
    CollegeSettings.findOneAndUpdate(
        { settingsKey: SETTINGS_KEY },
        { $setOnInsert: { settingsKey: SETTINGS_KEY } },
        { returnDocument: "after", upsert: true, runValidators: true }
    );

const firstValue = (value) => (Array.isArray(value) ? value[0] : value);

const cleanText = (value) => {
    if (value === undefined || value === null) {
        return value;
    }

    return String(firstValue(value)).trim();
};

const uploadedPath = (file) => `/uploads/college/${file.filename}`;

exports.getCollegeSettings = async (req, res) => {
    try {
        const settings = await CollegeSettings.findOne({ settingsKey: SETTINGS_KEY })
            || new CollegeSettings({ settingsKey: SETTINGS_KEY });

        res.json({
            success: true,
            data: settings
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.updateCollegeSettings = async (req, res) => {
    try {
        const settings = await getOrCreateSettings();
        const update = {};

        editableFields.forEach((field) => {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                update[field] = cleanText(req.body[field]);
            }
        });

        if (!update.collegeName && Object.prototype.hasOwnProperty.call(update, "collegeName")) {
            delete update.collegeName;
        }

        const logoFile = req.files?.collegeLogo?.[0] || req.files?.logo?.[0];
        const bannerFile = req.files?.collegeBanner?.[0] || req.files?.banner?.[0];

        if (logoFile) {
            update.logoUrl = uploadedPath(logoFile);
        }

        if (bannerFile) {
            update.bannerUrl = uploadedPath(bannerFile);
        }

        if (req.body.removeLogo === "true") {
            update.logoUrl = "";
        }

        if (req.body.removeBanner === "true") {
            update.bannerUrl = "";
        }

        Object.assign(settings, update, {
            updatedBy: req.user?.id || null
        });

        await settings.save();

        await logActivity({
            user: req.user,
            activityType: "College Settings Update",
            message: `${req.user?.name || "System"} updated college branding settings.`,
            category: "system",
            notifyAdmin: false
        });

        res.json({
            success: true,
            message: "College settings updated successfully",
            data: settings
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
