const Subject = require("../models/Subject");
const SubjectAllocation = require("../models/SubjectAllocation");
const { syncAllocationToStudents } = require("../services/studentEnrollmentService");

// CREATE SUBJECT
exports.createSubject = async (req, res) => {
    try {
        const { subjectName, subjectCode, credits, department, semester, category, language } = req.body;

        if (!subjectName || !subjectCode || !credits || !department || !semester) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided"
            });
        }

        const existingSubject = await Subject.findOne({ subjectCode });
        if (existingSubject) {
            return res.status(400).json({
                success: false,
                message: "Subject code already exists"
            });
        }

        const subject = await Subject.create({
            ...req.body,
            category: category || (language ? "language" : "core"),
            language: language || null
        });

        res.status(201).json({
            success: true,
            message: "Subject created successfully",
            data: subject
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ALL SUBJECTS
exports.getAllSubjects = async (req, res) => {
    try {
        const { page = 1, limit = 10, department, semester } = req.query;
        let filter = {};

        if (department) {
            const escapedDepartment = String(department).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.department = new RegExp(`^${escapedDepartment}$`, "i");
        }
        if (semester) filter.semester = parseInt(semester);

        const skip = (page - 1) * limit;
        const subjects = await Subject.find(filter)
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Subject.countDocuments(filter);

        res.json({
            success: true,
            data: subjects,
            pagination: {
                total,
                pages: Math.ceil(total / limit),
                currentPage: parseInt(page)
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET SINGLE SUBJECT
exports.getSubjectById = async (req, res) => {
    try {
        const subject = await Subject.findById(req.params.id);

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found"
            });
        }

        res.json({ success: true, data: subject });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE SUBJECT
exports.updateSubject = async (req, res) => {
    try {
        const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { returnDocument: "after" });

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found"
            });
        }

        res.json({
            success: true,
            message: "Subject updated successfully",
            data: subject
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// DELETE SUBJECT
exports.deleteSubject = async (req, res) => {
    try {
        const subject = await Subject.findByIdAndUpdate(req.params.id, { status: "inactive" });

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: "Subject not found"
            });
        }

        res.json({
            success: true,
            message: "Subject deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ALLOCATE FACULTY TO SUBJECT
exports.allocateFacultyToSubject = async (req, res) => {
    try {
        const {
            subjectId,
            facultyId,
            department,
            semester,
            section,
            academicYear,
            className,
            studentIds = []
        } = req.body;

        if (!subjectId || !facultyId || !department || !semester || !academicYear) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided"
            });
        }

        const allocation = await SubjectAllocation.create({
            subject: subjectId,
            faculty: facultyId,
            department,
            semester,
            section,
            className,
            assignedStudents: studentIds,
            enrolledStudents: studentIds.length,
            academicYear
        });

        res.status(201).json({
            success: true,
            message: "Faculty allocated successfully",
            data: allocation
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ASSIGN SUBJECT TO CLASS
exports.assignSubjectToClass = async (req, res) => {
    try {
        const {
            subjectId,
            facultyId,
            department,
            semester,
            section = "A",
            className,
            academicYear
        } = req.body;

        if (!subjectId || !facultyId || !department || !semester || !academicYear) {
            return res.status(400).json({
                success: false,
                message: "Subject, faculty, department, semester, and academic year are required"
            });
        }

        const allocation = await SubjectAllocation.findOneAndUpdate(
            {
                subject: subjectId,
                faculty: facultyId,
                department,
                semester,
                section,
                academicYear,
                status: "active"
            },
            {
                subject: subjectId,
                faculty: facultyId,
                department,
                semester,
                section,
                className: className || `${department} Sem ${semester}-${section}`,
                academicYear,
                status: "active"
            },
            { returnDocument: "after", upsert: true, runValidators: true }
        )
            .populate("subject")
            .populate("faculty", "fullName employeeId designation");

        await syncAllocationToStudents(allocation);

        res.json({
            success: true,
            message: "Subject assigned to class successfully",
            data: allocation
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ASSIGN SUBJECT TO STUDENTS
exports.assignSubjectToStudents = async (req, res) => {
    try {
        const { allocationId, studentIds = [] } = req.body;

        if (!allocationId || !Array.isArray(studentIds)) {
            return res.status(400).json({
                success: false,
                message: "Allocation ID and studentIds array are required"
            });
        }

        const allocation = await SubjectAllocation.findByIdAndUpdate(
            allocationId,
            {
                assignedStudents: studentIds,
                enrolledStudents: studentIds.length
            },
            { returnDocument: "after", runValidators: true }
        )
            .populate("subject")
            .populate("faculty", "fullName employeeId designation")
            .populate("assignedStudents", "name rollNumber course year");

        if (!allocation) {
            return res.status(404).json({
                success: false,
                message: "Subject allocation not found"
            });
        }

        res.json({
            success: true,
            message: "Students assigned successfully",
            data: allocation
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ALL SUBJECT ALLOCATIONS
exports.getAllAllocations = async (req, res) => {
    try {
        const { department, facultyId, subjectId, status = "active" } = req.query;
        const filter = {};

        if (department) filter.department = department;
        if (facultyId) filter.faculty = facultyId;
        if (subjectId) filter.subject = subjectId;
        if (status) filter.status = status;

        const allocations = await SubjectAllocation.find(filter)
            .populate("subject")
            .populate("faculty", "fullName employeeId designation facultyRole languageSpecialization")
            .populate("assignedStudents", "name rollNumber course year")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: allocations
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ALLOCATIONS BY FACULTY
exports.getAllocationsByFaculty = async (req, res) => {
    try {
        const { facultyId } = req.params;
        const allocations = await SubjectAllocation.find({ faculty: facultyId })
            .populate("subject")
            .populate("faculty", "fullName employeeId");

        res.json({
            success: true,
            data: allocations
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ALLOCATIONS BY DEPARTMENT
exports.getAllocationsByDepartment = async (req, res) => {
    try {
        const { department } = req.params;
        const allocations = await SubjectAllocation.find({ department, status: "active" })
            .populate("subject")
            .populate("faculty", "fullName employeeId designation");

        res.json({
            success: true,
            data: allocations
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = exports;
