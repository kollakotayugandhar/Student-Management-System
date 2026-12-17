const mongoose = require("mongoose");
const Examination = require("../models/Examination");
const SubjectAllocation = require("../models/SubjectAllocation");
const Faculty = require("../models/Faculty");
const { resolveStudentForUser } = require("../services/studentAccessService");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");

const examinationError = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getExaminations = async (req, res) => {
    try {
        const role = req.user?.role;
        const filter = { status: { $ne: "cancelled" } };
        if (ADMIN_ROLES.includes(role) || role === "principal") {
            // Administrators and principals can review college-wide examinations.
        } else if (role === "student") {
            const student = await resolveStudentForUser(req.user);
            if (!student || student.status !== "active") {
                throw examinationError("Active student profile not found", 404);
            }
            const department = String(student.department || student.course || "").trim();
            if (!department) {
                return res.json({ success: true, data: [] });
            }
            filter.department = new RegExp(`^${escapeRegex(department)}$`, "i");
            filter.semester = Number(student.semester || student.year);
            filter.section = new RegExp(`^${escapeRegex(student.section || "A")}$`, "i");
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            filter.examDate = { $gte: today };
            filter.status = "scheduled";
        } else if (FACULTY_ROLES.includes(role)) {
            if (!req.user.facultyId || !mongoose.Types.ObjectId.isValid(req.user.facultyId)) {
                throw examinationError("Faculty identity not found", 403);
            }
            if (role === "hod") {
                const faculty = await Faculty.findOne({ _id: req.user.facultyId, status: "active" }).select("department");
                if (!faculty) throw examinationError("HOD faculty record not found", 403);
                filter.department = new RegExp(`^${escapeRegex(faculty.department)}$`, "i");
            } else {
                filter.faculty = req.user.facultyId;
            }
        } else {
            throw examinationError("Examination access denied", 403);
        }

        const examinationQuery = Examination.find(filter)
            .populate("subject", "subjectName subjectCode")
            .populate("faculty", "fullName employeeId")
            .sort({ examDate: 1, title: 1 });
        if (role === "student") {
            examinationQuery.populate("allocation", "department semester section");
        } else {
            examinationQuery.populate({
                path: "allocation",
                populate: { path: "assignedStudents", select: "name rollNumber course year semester section department" }
            });
        }
        const examinations = await examinationQuery;
        res.json({ success: true, data: examinations });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

const createExamination = async (req, res) => {
    try {
        const role = req.user?.role;
        const isAdministrator = ADMIN_ROLES.includes(role) || role === "principal";
        const isFaculty = FACULTY_ROLES.includes(role);
        if (!isAdministrator && !isFaculty) {
            throw examinationError("Examination creation access denied", 403);
        }

        const { title, allocationId, examDate, maxMarks } = req.body;
        if (!String(title || "").trim() || !mongoose.Types.ObjectId.isValid(allocationId)) {
            throw examinationError("Exam title and a valid subject allocation are required", 400);
        }
        const date = new Date(examDate);
        if (!examDate || Number.isNaN(date.getTime())) {
            throw examinationError("A valid examination date is required", 400);
        }
        const maximum = Number(maxMarks);
        if (!Number.isFinite(maximum) || maximum <= 0 || maximum > 1000) {
            throw examinationError("Maximum marks must be between 1 and 1000", 400);
        }

        const allocation = await SubjectAllocation.findOne({ _id: allocationId, status: "active" })
            .populate("subject", "subjectName subjectCode status")
            .populate("faculty", "fullName employeeId department status");
        if (!allocation || allocation.subject?.status !== "active" || allocation.faculty?.status !== "active") {
            throw examinationError("Active subject allocation, subject, and faculty are required", 404);
        }

        if (isFaculty && role !== "principal") {
            if (!req.user.facultyId || !mongoose.Types.ObjectId.isValid(req.user.facultyId)) {
                throw examinationError("Faculty identity not found", 403);
            }
            if (role === "hod") {
                const hod = await Faculty.findById(req.user.facultyId).select("department");
                if (!hod || hod.department.trim().toLowerCase() !== allocation.department.trim().toLowerCase()) {
                    throw examinationError("HODs can schedule examinations only in their department", 403);
                }
            } else if (String(allocation.faculty._id) !== String(req.user.facultyId)) {
                throw examinationError("You can schedule examinations only for your assigned subjects", 403);
            }
        }

        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dayStart);
        dayEnd.setDate(dayEnd.getDate() + 1);
        const duplicate = await Examination.exists({
            allocation: allocation._id,
            title: new RegExp(`^${escapeRegex(String(title).trim())}$`, "i"),
            examDate: { $gte: dayStart, $lt: dayEnd },
            status: { $ne: "cancelled" }
        });
        if (duplicate) {
            throw examinationError("An examination with this title is already scheduled for that class and date", 409);
        }

        const examination = await Examination.create({
            title: String(title).trim(),
            subject: allocation.subject._id,
            allocation: allocation._id,
            faculty: allocation.faculty._id,
            department: allocation.department,
            semester: allocation.semester,
            section: allocation.section || "A",
            academicYear: allocation.academicYear,
            examDate: date,
            maxMarks: maximum,
            createdBy: mongoose.Types.ObjectId.isValid(req.user?.id) ? req.user.id : undefined
        });
        await examination.populate([
            { path: "subject", select: "subjectName subjectCode" },
            { path: "faculty", select: "fullName employeeId" },
            { path: "allocation", populate: { path: "assignedStudents", select: "name rollNumber" } }
        ]);
        res.status(201).json({ success: true, message: "Examination scheduled successfully", data: examination });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

module.exports = { createExamination, getExaminations };
