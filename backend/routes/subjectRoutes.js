const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const hodMiddleware = require("../middleware/hodMiddleware");

const {
    createSubject,
    getAllSubjects,
    getSubjectById,
    updateSubject,
    deleteSubject,
    allocateFacultyToSubject,
    assignSubjectToClass,
    assignSubjectToStudents,
    getAllAllocations,
    getAllocationsByFaculty,
    getAllocationsByDepartment
} = require("../controllers/subjectController");

// Subject Management (Admin/HOD only)
router.post("/", protect, adminOnly, createSubject);
router.get("/", protect, getAllSubjects);
router.get("/:id", protect, getSubjectById);
router.put("/:id", protect, adminOnly, updateSubject);
router.delete("/:id", protect, adminOnly, deleteSubject);

// Subject Allocation
router.post("/allocate/faculty", protect, hodMiddleware, allocateFacultyToSubject);
router.post("/allocate/class", protect, hodMiddleware, assignSubjectToClass);
router.post("/allocate/students", protect, hodMiddleware, assignSubjectToStudents);
router.get("/allocations/list", protect, getAllAllocations);
router.get("/faculty/:facultyId", protect, getAllocationsByFaculty);
router.get("/department/:department", protect, getAllocationsByDepartment);

module.exports = router;
