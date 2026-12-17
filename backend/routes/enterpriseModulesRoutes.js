const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const adminRoles = allowRoles("admin", "super_admin", "principal");
const libraryManagerRoles = allowRoles("admin", "super_admin", "librarian");
const transportManagerRoles = allowRoles("admin", "super_admin", "transport_manager");
const hostelManagerRoles = allowRoles("admin", "super_admin", "principal", "warden");
const {
    getEnterpriseOverview,
    getPlacementDrives,
    createPlacementDrive,
    getPlacementOutcomes,
    createPlacementOutcome,
    getMyPlacementOpportunities,
    applyToPlacementDrive,
    getPlacementApplications,
    updatePlacementApplicationStatus,
    getEvents,
    createEvent,
    getAlumni,
    createAlumni,
    getEmployees,
    createEmployee,
    getBooks,
    createBook,
    getLibraryLoans,
    getMyLibraryLoans,
    issueLibraryBook,
    returnLibraryBook,
    getRooms,
    createRoom,
    getVehicles,
    createVehicle,
    getTransportAssignments,
    getMyTransportAssignment,
    assignTransport,
    updateVehicle,
    deactivateVehicle
} = require("../controllers/enterpriseModulesController");

router.get("/overview", protect, adminRoles, getEnterpriseOverview);
router.get("/placements", protect, getPlacementDrives);
router.post("/placements", protect, adminRoles, createPlacementDrive);
router.get("/placements/outcomes", protect, allowRoles("admin", "super_admin", "principal"), getPlacementOutcomes);
router.post("/placements/outcomes", protect, allowRoles("admin", "super_admin", "principal"), createPlacementOutcome);
router.get("/placements/me", protect, getMyPlacementOpportunities);
router.post("/placements/:driveId/apply", protect, applyToPlacementDrive);
router.get("/placements/applications", protect, adminRoles, getPlacementApplications);
router.get("/placements/:driveId/applications", protect, adminRoles, (req, res, next) => getPlacementApplications(req, res, next));
router.patch("/placements/applications/:id/status", protect, adminRoles, updatePlacementApplicationStatus);
router.get("/events", protect, getEvents);
router.post("/events", protect, adminRoles, createEvent);
router.get("/alumni", protect, adminRoles, getAlumni);
router.post("/alumni", protect, adminRoles, createAlumni);
router.get("/employees", protect, adminRoles, getEmployees);
router.post("/employees", protect, adminRoles, createEmployee);
router.get("/books", protect, getBooks);
router.post("/books", protect, libraryManagerRoles, createBook);
router.get("/library-loans", protect, allowRoles("admin", "super_admin", "librarian"), getLibraryLoans);
router.get("/library-loans/me", protect, getMyLibraryLoans);
router.post("/library-loans", protect, allowRoles("admin", "super_admin", "librarian"), issueLibraryBook);
router.patch("/library-loans/:id/return", protect, allowRoles("admin", "super_admin", "librarian"), returnLibraryBook);
router.get("/rooms", protect, hostelManagerRoles, getRooms);
router.post("/rooms", protect, hostelManagerRoles, createRoom);
router.get("/vehicles", protect, transportManagerRoles, getVehicles);
router.post("/vehicles", protect, transportManagerRoles, createVehicle);
router.patch("/vehicles/:id", protect, transportManagerRoles, updateVehicle);
router.delete("/vehicles/:id", protect, transportManagerRoles, deactivateVehicle);
router.get("/transport/assignments", protect, allowRoles("admin", "super_admin", "transport_manager"), getTransportAssignments);
router.get("/transport/assignments/me", protect, getMyTransportAssignment);
router.post("/transport/assignments", protect, allowRoles("admin", "super_admin", "transport_manager"), assignTransport);

module.exports = router;
