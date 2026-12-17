const mongoose = require("mongoose");
const Timetable = require("../models/Timetable");
const SubjectAllocation = require("../models/SubjectAllocation");
const Faculty = require("../models/Faculty");
const { resolveStudentForUser } = require("../services/studentAccessService");
const { isValidTimeRange } = require("../utils/timetableValidation");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const timetableError = (message, statusCode) => Object.assign(new Error(message), { statusCode });
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const resolveSchedulePayload = async (data, req) => {
    const { subject, faculty, department, semester, section = "A", academicYear } = data;
    if (!mongoose.Types.ObjectId.isValid(subject) || !mongoose.Types.ObjectId.isValid(faculty)) {
        throw timetableError("A valid subject and faculty allocation are required", 400);
    }

    const normalizedDepartment = String(department || "").trim();
    const normalizedSection = String(section || "A").trim().toUpperCase() || "A";
    const normalizedAcademicYear = String(academicYear || "").trim();
    const normalizedSemester = Number(semester);
    if (!normalizedDepartment || !normalizedAcademicYear || !Number.isInteger(normalizedSemester)) {
        throw timetableError("Department, semester, and academic year are required", 400);
    }

    const allocation = await SubjectAllocation.findOne({
        subject,
        faculty,
        department: new RegExp(`^${escapeRegex(normalizedDepartment)}$`, "i"),
        semester: normalizedSemester,
        section: new RegExp(`^${escapeRegex(normalizedSection)}$`, "i"),
        academicYear: normalizedAcademicYear,
        status: "active"
    })
        .populate("subject", "status")
        .populate("faculty", "status");
    if (!allocation) {
        throw timetableError("Timetable entries require an active matching subject allocation", 400);
    }
    if (allocation.subject?.status !== "active" || allocation.faculty?.status !== "active") {
        throw timetableError("Timetable entries require active subject and faculty records", 400);
    }

    if (req.user?.role === "hod") {
        if (!mongoose.Types.ObjectId.isValid(req.user.facultyId)) {
            throw timetableError("HOD faculty record not found", 403);
        }
        const hod = await Faculty.findById(req.user.facultyId).select("department");
        if (!hod || String(hod.department).trim().toLowerCase() !== allocation.department.trim().toLowerCase()) {
            throw timetableError("HODs can manage timetables only in their department", 403);
        }
    }

    const dayOfWeek = String(data.dayOfWeek || "");
    const startTime = String(data.startTime || "");
    const endTime = String(data.endTime || "");
    const classroom = String(data.classroom || "").trim().toUpperCase();
    if (!DAYS.includes(dayOfWeek)) throw timetableError("Select a valid day of the week", 400);
    if (!isValidTimeRange(startTime, endTime)) {
        throw timetableError("Use valid 24-hour times and ensure the end time is after the start time", 400);
    }
    if (!classroom) throw timetableError("Classroom is required", 400);

    return {
        subject: allocation.subject._id,
        faculty: allocation.faculty._id,
        department: allocation.department,
        semester: allocation.semester,
        section: allocation.section,
        academicYear: allocation.academicYear,
        dayOfWeek,
        startTime,
        endTime,
        classroom
    };
};

const assertNoScheduleConflict = async (schedule, excludedId) => {
    const filter = {
        status: "active",
        dayOfWeek: schedule.dayOfWeek,
        academicYear: schedule.academicYear,
        startTime: { $lt: schedule.endTime },
        endTime: { $gt: schedule.startTime },
        $or: [
            { faculty: schedule.faculty },
            { classroom: new RegExp(`^${escapeRegex(schedule.classroom)}$`, "i") },
            {
                department: new RegExp(`^${escapeRegex(schedule.department)}$`, "i"),
                semester: schedule.semester,
                section: new RegExp(`^${escapeRegex(schedule.section)}$`, "i")
            }
        ]
    };
    if (excludedId) filter._id = { $ne: excludedId };
    if (await Timetable.exists(filter)) {
        throw timetableError("The faculty, class, or classroom already has a session during that time", 409);
    }
};

const assertFacultyScheduleAccess = async (req, facultyId) => {
    if (ADMIN_ROLES.includes(req.user?.role) || req.user?.role === "principal") return;
    if (!FACULTY_ROLES.includes(req.user?.role) || !req.user?.facultyId) {
        throw timetableError("Faculty timetable access denied", 403);
    }

    if (req.user.role !== "hod") {
        if (String(req.user.facultyId) !== String(facultyId)) {
            throw timetableError("You can view only your own timetable", 403);
        }
        return;
    }
    if (!mongoose.Types.ObjectId.isValid(req.user.facultyId)) {
        throw timetableError("HOD faculty record not found", 403);
    }

    const [hod, faculty] = await Promise.all([
        Faculty.findById(req.user.facultyId).select("department"),
        Faculty.findById(facultyId).select("department")
    ]);
    if (!hod || !faculty || hod.department.trim().toLowerCase() !== faculty.department.trim().toLowerCase()) {
        throw timetableError("HODs can view faculty timetables only in their department", 403);
    }
};

// CREATE TIMETABLE ENTRY
exports.createTimetable = async (req, res) => {
    try {
        const schedule = await resolveSchedulePayload(req.body, req);
        await assertNoScheduleConflict(schedule);
        const timetable = await Timetable.create(schedule);
        await timetable.populate([
            { path: "subject", select: "subjectName subjectCode" },
            { path: "faculty", select: "fullName employeeId" }
        ]);

        res.status(201).json({
            success: true,
            message: "Timetable entry created successfully",
            data: timetable
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

// GET THE SIGNED-IN STUDENT'S TIMETABLE
exports.getMyStudentTimetable = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            throw timetableError("Student timetable access required", 403);
        }
        const student = await resolveStudentForUser(req.user);
        if (!student || student.status !== "active") {
            throw timetableError("Active student profile not found", 404);
        }
        const department = String(student.department || student.course || "").trim();
        if (!department) {
            throw timetableError("Student class is not configured", 404);
        }

        const timetable = await Timetable.find({
            department: new RegExp(`^${escapeRegex(department)}$`, "i"),
            semester: Number(student.semester || student.year),
            section: new RegExp(`^${escapeRegex(student.section || "A")}$`, "i"),
            status: "active"
        })
            .populate("subject", "subjectName subjectCode")
            .populate("faculty", "fullName employeeId")
            .sort({ dayOfWeek: 1, startTime: 1 });

        res.json({ success: true, data: timetable });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

// GET FACULTY TIMETABLE
exports.getFacultyTimetable = async (req, res) => {
    try {
        const { facultyId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(facultyId)) {
            throw timetableError("Invalid faculty ID", 400);
        }
        await assertFacultyScheduleAccess(req, facultyId);
        const timetable = await Timetable.find({ faculty: facultyId, status: "active" })
            .populate("subject", "subjectName subjectCode")
            .sort({ dayOfWeek: 1, startTime: 1 });

        res.json({ success: true, data: timetable });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

// GET TIMETABLE BY DEPARTMENT
exports.getTimetableByDepartment = async (req, res) => {
    try {
        const { department, semester } = req.params;
        const semesterNumber = Number(semester);
        if (!Number.isInteger(semesterNumber) || semesterNumber < 1) {
            throw timetableError("Invalid semester", 400);
        }

        if (req.user?.role === "hod") {
            if (!mongoose.Types.ObjectId.isValid(req.user.facultyId)) {
                throw timetableError("HOD faculty record not found", 403);
            }
            const hod = await Faculty.findById(req.user.facultyId).select("department");
            if (!hod || hod.department.trim().toLowerCase() !== String(department).trim().toLowerCase()) {
                throw timetableError("HODs can view timetables only in their department", 403);
            }
        } else if (!ADMIN_ROLES.includes(req.user?.role) && req.user?.role !== "principal") {
            throw timetableError("Department timetable access denied", 403);
        }

        const timetable = await Timetable.find({
            department: new RegExp(`^${escapeRegex(department)}$`, "i"),
            semester: semesterNumber,
            status: "active"
        })
            .populate("faculty", "fullName employeeId")
            .populate("subject", "subjectName subjectCode")
            .sort({ dayOfWeek: 1, startTime: 1 });

        res.json({ success: true, data: timetable });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE TIMETABLE
exports.updateTimetable = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            throw timetableError("Invalid timetable ID", 400);
        }
        const existing = await Timetable.findById(req.params.id);
        if (!existing || existing.status !== "active") {
            throw timetableError("Active timetable entry not found", 404);
        }
        const schedule = await resolveSchedulePayload({ ...existing.toObject(), ...req.body }, req);
        await assertNoScheduleConflict(schedule, existing._id);
        const timetable = await Timetable.findByIdAndUpdate(
            existing._id,
            schedule,
            { returnDocument: "after", runValidators: true }
        );
        await timetable.populate([
            { path: "subject", select: "subjectName subjectCode" },
            { path: "faculty", select: "fullName employeeId" }
        ]);

        res.json({
            success: true,
            message: "Timetable updated successfully",
            data: timetable
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

// DELETE TIMETABLE
exports.deleteTimetable = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            throw timetableError("Invalid timetable ID", 400);
        }
        const existing = await Timetable.findById(req.params.id);
        if (!existing || existing.status !== "active") {
            throw timetableError("Active timetable entry not found", 404);
        }
        if (req.user?.role === "hod") {
            if (!mongoose.Types.ObjectId.isValid(req.user.facultyId)) {
                throw timetableError("HOD faculty record not found", 403);
            }
            const hod = await Faculty.findById(req.user.facultyId).select("department");
            if (!hod || hod.department.trim().toLowerCase() !== existing.department.trim().toLowerCase()) {
                throw timetableError("HODs can manage timetables only in their department", 403);
            }
        }
        await Timetable.findByIdAndUpdate(existing._id, { status: "cancelled" }, { runValidators: true });

        res.json({
            success: true,
            message: "Timetable entry cancelled successfully"
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = exports;
