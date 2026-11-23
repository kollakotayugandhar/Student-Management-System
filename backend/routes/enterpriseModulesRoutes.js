const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const allowRoles = require("../middleware/roleMiddleware");
const {
    getEnterpriseOverview,
    getPlacementDrives,
    createPlacementDrive,
    getPlacementOutcomes,
    createPlacementOutcome,
    getEvents,
    createEvent,
    getAlumni,
    createAlumni,
    getEmployees,
    createEmployee,
    getBooks,
    createBook,
    getLibraryLoans,
    issueLibraryBook,
    returnLibraryBook,
    getRooms,
    createRoom,
    getVehicles,
    createVehicle,
    getTransportAssignments,
    assignTransport
} = require("../controllers/enterpriseModulesController");

router.get("/overview", protect, getEnterpriseOverview);
router.get("/placements", protect, getPlacementDrives);
router.post("/placements", protect, createPlacementDrive);
router.get("/placements/outcomes", protect, allowRoles("admin", "super_admin", "principal"), getPlacementOutcomes);
router.post("/placements/outcomes", protect, allowRoles("admin", "super_admin", "principal"), createPlacementOutcome);
router.get("/events", protect, getEvents);
router.post("/events", protect, createEvent);
router.get("/alumni", protect, getAlumni);
router.post("/alumni", protect, createAlumni);
router.get("/employees", protect, getEmployees);
router.post("/employees", protect, createEmployee);
router.get("/books", protect, getBooks);
router.post("/books", protect, createBook);
router.get("/library-loans", protect, allowRoles("admin", "super_admin", "librarian"), getLibraryLoans);
router.post("/library-loans", protect, allowRoles("admin", "super_admin", "librarian"), issueLibraryBook);
router.patch("/library-loans/:id/return", protect, allowRoles("admin", "super_admin", "librarian"), returnLibraryBook);
router.get("/rooms", protect, getRooms);
router.post("/rooms", protect, createRoom);
router.get("/vehicles", protect, getVehicles);
router.post("/vehicles", protect, createVehicle);
router.get("/transport/assignments", protect, allowRoles("admin", "super_admin", "transport_manager"), getTransportAssignments);
router.post("/transport/assignments", protect, allowRoles("admin", "super_admin", "transport_manager"), assignTransport);

module.exports = router;
