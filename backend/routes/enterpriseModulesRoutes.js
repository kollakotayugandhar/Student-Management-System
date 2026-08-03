const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const {
    getEnterpriseOverview,
    getPlacementDrives,
    createPlacementDrive,
    getEvents,
    createEvent,
    getAlumni,
    createAlumni,
    getEmployees,
    createEmployee,
    getBooks,
    createBook,
    getRooms,
    createRoom,
    getVehicles,
    createVehicle
} = require("../controllers/enterpriseModulesController");

router.get("/overview", protect, getEnterpriseOverview);
router.get("/placements", protect, getPlacementDrives);
router.post("/placements", protect, createPlacementDrive);
router.get("/events", protect, getEvents);
router.post("/events", protect, createEvent);
router.get("/alumni", protect, getAlumni);
router.post("/alumni", protect, createAlumni);
router.get("/employees", protect, getEmployees);
router.post("/employees", protect, createEmployee);
router.get("/books", protect, getBooks);
router.post("/books", protect, createBook);
router.get("/rooms", protect, getRooms);
router.post("/rooms", protect, createRoom);
router.get("/vehicles", protect, getVehicles);
router.post("/vehicles", protect, createVehicle);

module.exports = router;
