const Student = require("../models/Student");
const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const TeachingMaterial = require("../models/TeachingMaterial");
const Faculty = require("../models/Faculty");
const Leave = require("../models/Leave");
const Salary = require("../models/Salary");
const Timetable = require("../models/Timetable");
const SubjectAllocation = require("../models/SubjectAllocation");
const { getFacultyAllowedStudentIds } = require("../utils/academicAccess");
const { ADMIN_ROLES, FACULTY_ROLES } = require("../utils/roles");
const { createExamination } = require("./examinationController");
const { createResult } = require("./resultController");
const { createAssignment } = require("./assignmentController");
const facultyPortalRoles = [...ADMIN_ROLES, ...FACULTY_ROLES];

const attendanceLookup = (studentId, subject, dateKey) => {
    const start = new Date(`${dateKey}T00:00:00.000Z`);
    return {
        studentId,
        subject,
        $or: [
            { dateKey },
            { date: { $gte: start, $lt: new Date(start.getTime() + 24 * 60 * 60 * 1000) } }
        ]
    };
};

const findFaculty = (facultyId) => {
    const query = /^[a-f\d]{24}$/i.test(String(facultyId))
        ? { $or: [{ _id: facultyId }, { employeeId: facultyId }] }
        : { employeeId: facultyId };

    return Faculty.findOne(query);
};

const assertFacultyPortalAccess = (user, facultyRecord) => {
    if (!facultyPortalRoles.includes(user?.role)) {
        throw Object.assign(new Error("Faculty portal access required"), { statusCode: 403 });
    }

    if (FACULTY_ROLES.includes(user.role) && String(user.facultyId || "") !== String(facultyRecord._id)) {
        throw Object.assign(new Error("You can only access your own faculty account"), { statusCode: 403 });
    }
};

const getAuthorizedFacultyRecord = async (req, requestedFacultyId) => {
    if (!facultyPortalRoles.includes(req.user?.role)) {
        throw Object.assign(new Error("Faculty portal access required"), { statusCode: 403 });
    }

    if (FACULTY_ROLES.includes(req.user.role) && !req.user.facultyId) {
        throw Object.assign(new Error("Faculty identity not found"), { statusCode: 403 });
    }

    const facultyRecord = await findFaculty(requestedFacultyId || req.user.facultyId);
    if (!facultyRecord) {
        throw Object.assign(new Error("Faculty not found"), { statusCode: 404 });
    }

    assertFacultyPortalAccess(req.user, facultyRecord);
    return facultyRecord;
};

exports.getFacultyDashboard = async (req, res) => {
    try {
        if (!req.params.facultyId && !req.user?.facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const facultyRecord = await getAuthorizedFacultyRecord(req, req.params.facultyId);
        const facultyId = facultyRecord._id;

        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" })
            .populate("subject")
            .populate("assignedStudents", "name rollNumber course year section department")
            .lean();

        const allowedStudentIds = getFacultyAllowedStudentIds(allocations, facultyId);

        const [faculty, students, attendance, marks, assignments, leaveRecords, salary, timetable] = await Promise.all([
            Faculty.findById(facultyId).lean(),
            Student.find({ _id: { $in: allowedStudentIds.length ? allowedStudentIds : [null] }, status: "active" }).limit(10).lean(),
            Attendance.find({ faculty: facultyId, studentId: { $in: allowedStudentIds.length ? allowedStudentIds : [null] } }).sort({ createdAt: -1 }).limit(10),
            Result.find({ faculty: facultyId, studentId: { $in: allowedStudentIds.length ? allowedStudentIds : [null] } }).sort({ createdAt: -1 }).limit(10),
            TeachingMaterial.find({
                status: "active",
                materialType: "assignment",
                faculty: facultyId,
            }).sort({ dueDate: 1, createdAt: -1 }).limit(10),
            Leave.find({ facultyId }).sort({ createdAt: -1 }).limit(10),
            Salary.find({ facultyId }).sort({ createdAt: -1 }).limit(10),
            Timetable.find({ faculty: facultyId }).sort({ dayOfWeek: 1, startTime: 1 }).limit(10)
        ]);

        res.json({
            success: true,
            data: {
                faculty,
                allocations,
                students,
                attendance,
                marks,
                assignments,
                leaveRecords,
                salary,
                timetable
            }
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

exports.markFacultyAttendance = async (req, res) => {
    try {
        const { studentId, status = "Present", subject = "General", date } = req.body;
        const requestedFacultyId = req.params.facultyId || req.user?.facultyId;
        if (!studentId || !requestedFacultyId) {
            return res.status(400).json({ success: false, message: "Student and faculty are required" });
        }

        const facultyRecord = await getAuthorizedFacultyRecord(req, requestedFacultyId);

        const dateKey = date ? String(date).slice(0, 10) : new Date().toISOString().slice(0, 10);
        const storedDate = new Date(`${dateKey}T00:00:00.000Z`);
        const studentQuery = mongoose.Types.ObjectId.isValid(studentId)
            ? { $or: [{ _id: studentId }, { studentId }, { rollNumber: studentId }] }
            : { $or: [{ studentId }, { rollNumber: studentId }] };
        const studentRecord = await Student.findOne(studentQuery);
        if (!studentRecord) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        const facultyId = facultyRecord._id;
        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" }).populate("subject", "subjectName subjectCode").lean();
        const allowedStudentIds = getFacultyAllowedStudentIds(allocations, facultyId);

        if (!allowedStudentIds.includes(String(studentRecord._id))) {
            return res.status(403).json({ success: false, message: "You are not assigned to this student or subject" });
        }

        const allocation = allocations.find((item) => {
            const name = item.subject?.subjectName || item.subject?.subjectCode || String(item.subject?._id || item.subject);
            return String(name).toLowerCase() === String(subject).toLowerCase() && allowedStudentIds.includes(String(studentRecord._id));
        });
        if (!allocation) {
            return res.status(403).json({ success: false, message: "You are not assigned to this student or subject" });
        }

        const attendance = await Attendance.findOneAndUpdate(
            attendanceLookup(studentRecord._id, subject, dateKey),
            {
                $set: {
                    faculty: facultyId,
                    allocation: allocation._id,
                    className: allocation.className || studentRecord.course || "",
                    section: String(allocation.section || studentRecord.section || "A").toUpperCase(),
                    status,
                    date: storedDate,
                    dateKey,
                    month: storedDate.toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
                    year: Number(dateKey.slice(0, 4))
                },
                $setOnInsert: { studentId: studentRecord._id, subject }
            },
            { returnDocument: "after", upsert: true, runValidators: true }
        );

        res.status(201).json({ success: true, data: attendance });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

exports.uploadMarks = async (req, res) => {
    try {
        await getAuthorizedFacultyRecord(req, req.params.facultyId);
        return createResult(req, res);
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

exports.uploadAssignment = async (req, res) => {
    try {
        await getAuthorizedFacultyRecord(req, req.params.facultyId);
        return createAssignment(req, res);
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

exports.uploadNotes = async (req, res) => {
    try {
        const facultyRecord = await getAuthorizedFacultyRecord(req, req.params.facultyId);
        const facultyId = facultyRecord._id;

        const { title, description, department, semester } = req.body;
        if (!title) {
            return res.status(400).json({ success: false, message: "Note title is required" });
        }

        const note = await TeachingMaterial.create({
            title,
            description,
            materialType: "note",
            faculty: facultyId,
            department,
            semester,
            status: "active"
        });

        res.status(201).json({ success: true, data: note });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

exports.createExam = async (req, res) => {
    try {
        await getAuthorizedFacultyRecord(req, req.params.facultyId);
        return createExamination(req, res);
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

exports.applyFacultyLeave = async (req, res) => {
    try {
        const facultyRecord = await getAuthorizedFacultyRecord(req, req.params.facultyId);
        const facultyId = facultyRecord._id;

        const { reason, fromDate, toDate } = req.body;
        if (!reason || !fromDate || !toDate) {
            return res.status(400).json({ success: false, message: "Reason and dates are required" });
        }

        const leave = await Leave.create({ facultyId, reason, fromDate, toDate, status: "pending" });
        res.status(201).json({ success: true, data: leave });
    } catch (error) {
        res.status(error.statusCode || 500).json({ success: false, message: error.message });
    }
};

exports.assertFacultyPortalAccess = assertFacultyPortalAccess;
