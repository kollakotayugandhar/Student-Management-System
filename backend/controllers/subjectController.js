const Subject = require("../models/Subject");
const SubjectAllocation = require("../models/SubjectAllocation");
const Faculty = require("../models/Faculty");
const Student = require("../models/Student");
const mongoose = require("mongoose");
const { syncAllocationToStudents, studentMatchesAllocationClass } = require("../services/studentEnrollmentService");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");

const allocationError = (message, statusCode) => Object.assign(new Error(message), { statusCode });

const assertHodDepartment = async (req, department) => {
    if (req.user?.role !== "hod") return;
    if (!mongoose.Types.ObjectId.isValid(req.user.facultyId)) {
        throw allocationError("HOD faculty record not found", 403);
    }
    const hod = await Faculty.findById(req.user.facultyId).select("department");
    if (!hod || String(hod.department).trim().toLowerCase() !== String(department || "").trim().toLowerCase()) {
        throw allocationError("HODs can manage allocations only in their department", 403);
    }
};

const resolveAllocationContext = async (req, { subjectId, facultyId, department, semester, section = "A" }) => {
    if (!mongoose.Types.ObjectId.isValid(subjectId) || !mongoose.Types.ObjectId.isValid(facultyId)) {
        throw allocationError("A valid subject and faculty are required", 400);
    }

    const [subject, faculty] = await Promise.all([
        Subject.findOne({ _id: subjectId, status: "active" }),
        Faculty.findOne({ _id: facultyId, status: "active" })
    ]);
    if (!subject) throw allocationError("Active subject not found", 404);
    if (!faculty) throw allocationError("Active faculty not found", 404);

    const resolvedDepartment = String(department || subject.department || "").trim();
    const resolvedSemester = Number(semester === undefined || semester === null || semester === "" ? subject.semester : semester);
    if (!resolvedDepartment || resolvedDepartment.toLowerCase() !== String(subject.department).trim().toLowerCase()) {
        throw allocationError("Allocation department must match the subject department", 400);
    }
    if (!Number.isInteger(resolvedSemester) || resolvedSemester !== Number(subject.semester)) {
        throw allocationError("Allocation semester must match the subject semester", 400);
    }

    await assertHodDepartment(req, resolvedDepartment);
    return {
        subject,
        faculty,
        department: resolvedDepartment,
        semester: resolvedSemester,
        section: String(section || "A").trim().toUpperCase() || "A"
    };
};

const resolveClassStudents = async (studentIds, allocationClass) => {
    if (!Array.isArray(studentIds)) {
        throw allocationError("studentIds must be an array", 400);
    }

    const uniqueIds = [...new Set(studentIds.map(String))];
    if (uniqueIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
        throw allocationError("One or more student IDs are invalid", 400);
    }
    if (!uniqueIds.length) return [];

    const students = await Student.find({ _id: { $in: uniqueIds }, status: "active" })
        .select("_id department course semester year section");
    if (students.length !== uniqueIds.length) {
        throw allocationError("All assigned students must be active registered students", 400);
    }
    if (students.some((student) => !studentMatchesAllocationClass(student, allocationClass))) {
        throw allocationError("Assigned students must match the allocation department, semester, and section", 400);
    }

    return students.map((student) => student._id);
};

const applyAllocationReadScope = async (req, filter) => {
    const role = req.user?.role;
    if (ADMIN_ROLES.includes(role) || role === "principal") return filter;

    if (!FACULTY_ROLES.includes(role) || !req.user?.facultyId) {
        throw allocationError("Academic allocation access denied", 403);
    }
    if (role === "hod") {
        if (!mongoose.Types.ObjectId.isValid(req.user.facultyId)) {
            throw allocationError("HOD faculty record not found", 403);
        }
        const hod = await Faculty.findById(req.user.facultyId).select("department");
        if (!hod) throw allocationError("HOD faculty record not found", 403);
        if (filter.department && String(filter.department).trim().toLowerCase() !== String(hod.department).trim().toLowerCase()) {
            throw allocationError("HODs can view allocations only in their department", 403);
        }
        filter.department = hod.department;
        return filter;
    }

    filter.faculty = req.user.facultyId;
    return filter;
};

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
        res.status(error.statusCode || 500).json({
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
        res.status(error.statusCode || 500).json({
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
        res.status(error.statusCode || 500).json({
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
        res.status(error.statusCode || 500).json({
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
        res.status(error.statusCode || 500).json({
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

        if (!subjectId || !facultyId || !String(academicYear || "").trim()) {
            return res.status(400).json({
                success: false,
                message: "Subject, faculty, and academic year are required"
            });
        }

        const allocationClass = await resolveAllocationContext(req, {
            subjectId,
            facultyId,
            department,
            semester,
            section
        });
        const assignedStudents = await resolveClassStudents(studentIds, allocationClass);
        const allocation = await SubjectAllocation.findOneAndUpdate(
            {
                subject: subjectId,
                faculty: facultyId,
                department: allocationClass.department,
                semester: allocationClass.semester,
                section: allocationClass.section,
                academicYear: String(academicYear).trim(),
                status: "active"
            },
            {
                subject: subjectId,
                faculty: facultyId,
                department: allocationClass.department,
                semester: allocationClass.semester,
                section: allocationClass.section,
                className: className || `${allocationClass.department} Sem ${allocationClass.semester}-${allocationClass.section}`,
                assignedStudents,
                enrolledStudents: assignedStudents.length,
                academicYear: String(academicYear).trim(),
                status: "active"
            },
            { returnDocument: "after", upsert: true, runValidators: true }
        );
        const savedAllocation = assignedStudents.length ? allocation : await syncAllocationToStudents(allocation);
        await savedAllocation.populate([
            { path: "subject" },
            { path: "faculty", select: "fullName employeeId designation" },
            { path: "assignedStudents", select: "name rollNumber course year" }
        ]);

        res.json({
            success: true,
            message: "Faculty allocated successfully",
            data: savedAllocation
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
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

        if (!subjectId || !facultyId || !String(academicYear || "").trim()) {
            return res.status(400).json({
                success: false,
                message: "Subject, faculty, and academic year are required"
            });
        }

        const allocationClass = await resolveAllocationContext(req, {
            subjectId,
            facultyId,
            department,
            semester,
            section
        });
        const allocation = await SubjectAllocation.findOneAndUpdate(
            {
                subject: subjectId,
                faculty: facultyId,
                department: allocationClass.department,
                semester: allocationClass.semester,
                section: allocationClass.section,
                academicYear: String(academicYear).trim(),
                status: "active"
            },
            {
                subject: subjectId,
                faculty: facultyId,
                department: allocationClass.department,
                semester: allocationClass.semester,
                section: allocationClass.section,
                className: className || `${allocationClass.department} Sem ${allocationClass.semester}-${allocationClass.section}`,
                academicYear: String(academicYear).trim(),
                status: "active"
            },
            { returnDocument: "after", upsert: true, runValidators: true }
        );

        const syncedAllocation = await syncAllocationToStudents(allocation);
        await syncedAllocation.populate([
            { path: "subject" },
            { path: "faculty", select: "fullName employeeId designation" },
            { path: "assignedStudents", select: "name rollNumber course year" }
        ]);

        res.json({
            success: true,
            message: "Subject assigned to class successfully",
            data: syncedAllocation
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

// ASSIGN SUBJECT TO STUDENTS
exports.assignSubjectToStudents = async (req, res) => {
    try {
        const { allocationId, studentIds = [] } = req.body;

        if (!mongoose.Types.ObjectId.isValid(allocationId) || !Array.isArray(studentIds)) {
            return res.status(400).json({
                success: false,
                message: "Allocation ID and studentIds array are required"
            });
        }

        const allocation = await SubjectAllocation.findById(allocationId);
        if (!allocation || allocation.status !== "active") {
            return res.status(404).json({
                success: false,
                message: "Active subject allocation not found"
            });
        }
        await assertHodDepartment(req, allocation.department);
        const assignedStudents = await resolveClassStudents(studentIds, allocation);

        const updatedAllocation = await SubjectAllocation.findByIdAndUpdate(
            allocationId,
            {
                assignedStudents,
                enrolledStudents: assignedStudents.length
            },
            { returnDocument: "after", runValidators: true }
        )
            .populate("subject")
            .populate("faculty", "fullName employeeId designation")
            .populate("assignedStudents", "name rollNumber course year");

        res.json({
            success: true,
            message: "Students assigned successfully",
            data: updatedAllocation
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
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

        await applyAllocationReadScope(req, filter);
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
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ALLOCATIONS BY FACULTY
exports.getAllocationsByFaculty = async (req, res) => {
    try {
        const { facultyId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(facultyId)) {
            throw allocationError("Invalid faculty ID", 400);
        }
        const filter = { faculty: facultyId, status: "active" };
        await applyAllocationReadScope(req, filter);
        const allocations = await SubjectAllocation.find(filter)
            .populate("subject")
            .populate("faculty", "fullName employeeId")
            .populate("assignedStudents", "name rollNumber course year");

        res.json({
            success: true,
            data: allocations
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

// GET ALLOCATIONS BY DEPARTMENT
exports.getAllocationsByDepartment = async (req, res) => {
    try {
        const { department } = req.params;
        const filter = { department, status: "active" };
        await applyAllocationReadScope(req, filter);
        const allocations = await SubjectAllocation.find(filter)
            .populate("subject")
            .populate("faculty", "fullName employeeId designation");

        res.json({
            success: true,
            data: allocations
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = exports;
