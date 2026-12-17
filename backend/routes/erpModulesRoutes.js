const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const reportRoles = allowRoles("admin", "super_admin", "principal");

const {
    getDepartments,
    getAssignments,
    getLibraryStatus,
    getHostelStatus,
    getTransportStatus,
    getParentPortal,
    getReports,
    generateReportPdf,
    downloadReportCsv,
    generateQrAttendance,
    getCertificates,
    getHallTickets,
    getActivityLogs,
    getModuleSummary,
    getProtectedReportSummary,
    getProtectedModuleSummary,
    getProtectedAssignments
} = require("../controllers/erpModulesController");

router.get("/departments", protect, getDepartments);
router.get("/assignments", protect, getProtectedAssignments);
router.get("/library", protect, getLibraryStatus);
router.get("/hostel", protect, getHostelStatus);
router.get("/transport", protect, getTransportStatus);
router.get("/parent-portal/:studentId", protect, getParentPortal);
router.get("/reports", protect, reportRoles, getProtectedReportSummary);
router.get("/reports/pdf", protect, reportRoles, generateReportPdf);
router.get("/reports/excel", protect, reportRoles, downloadReportCsv);
router.post("/qr-attendance", protect, reportRoles, generateQrAttendance);
router.get("/certificates/:studentId", protect, getCertificates);
router.get("/hall-tickets/:studentId", protect, getHallTickets);
router.get("/activity-logs", protect, reportRoles, getActivityLogs);
router.get("/module-summary", protect, getProtectedModuleSummary);

module.exports = router;
