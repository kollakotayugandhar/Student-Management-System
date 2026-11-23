const AdmissionApplication = require("../models/AdmissionApplication");

exports.createAdmissionApplication = async (req, res) => {
    try {
        const application = await AdmissionApplication.create(req.body);
        res.status(201).json({ success: true, data: application });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAdmissionApplications = async (req, res) => {
    try {
        const applications = await AdmissionApplication.find().sort({ createdAt: -1 });
        res.json({ success: true, data: applications });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateAdmissionApplication = async (req, res) => {
    try {
        const application = await AdmissionApplication.findByIdAndUpdate(req.params.id, req.body, { returnDocument: "after" });
        if (!application) {
            return res.status(404).json({ success: false, message: "Application not found" });
        }
        res.json({ success: true, data: application });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
