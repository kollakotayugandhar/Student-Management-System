const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const TeachingMaterial = require("../models/TeachingMaterial");
const Faculty = require("../models/Faculty");
const Leave = require("../models/Leave");
const Salary = require("../models/Salary");
const Timetable = require("../models/Timetable");
const SubjectAllocation = require("../models/SubjectAllocation");
const { getFacultyAllowedStudentIds } = require("../utils/academicAccess");

const findFaculty = (facultyId) => {
    const query = /^[a-f\d]{24}$/i.test(String(facultyId))
        ? { $or: [{ _id: facultyId }, { employeeId: facultyId }] }
        : { employeeId: facultyId };

    return Faculty.findOne(query);
};

exports.getFacultyDashboard = async (req, res) => {
    try {
        const requestedFacultyId = req.params.facultyId || req.user?.facultyId;
        if (!requestedFacultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const facultyRecord = await findFaculty(requestedFacultyId);
        if (!facultyRecord) {
            return res.status(404).json({ success: false, message: "Faculty not found" });
        }
        const facultyId = facultyRecord._id;

        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" })
            .populate("subject")
            .populate("assignedStudents", "name rollNumber course year")
            .lean();

        const allowedStudentIds = getFacultyAllowedStudentIds(allocations, facultyId);

        const [faculty, students, attendance, marks, assignments, leaveRecords, salary, timetable] = await Promise.all([
            Faculty.findById(facultyId).lean(),
            Student.find({ _id: { $in: allowedStudentIds.length ? allowedStudentIds : [null] }, status: "active" }).limit(10).lean(),
            Attendance.find({ faculty: facultyId, studentId: { $in: allowedStudentIds.length ? allowedStudentIds : [null] } }).sort({ createdAt: -1 }).limit(10),
            Result.find({ faculty: facultyId, studentId: { $in: allowedStudentIds.length ? allowedStudentIds : [null] } }).sort({ createdAt: -1 }).limit(10),
            TeachingMaterial.find({
                status: "active",
                faculty: facultyId,
                $or: [
                    { department: { $exists: true } },
                    { subject: { $in: allocations.map((allocation) => allocation.subject?._id || allocation.subject).filter(Boolean) } }
                ]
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
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.markFacultyAttendance = async (req, res) => {
    try {
        const { studentId, status = "Present", subject = "General", date } = req.body;
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!studentId || !facultyId) {
            return res.status(400).json({ success: false, message: "Student and faculty are required" });
        }

        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" }).lean();
        const allowedStudentIds = getFacultyAllowedStudentIds(allocations, facultyId);

        if (!allowedStudentIds.includes(String(studentId))) {
            return res.status(403).json({ success: false, message: "You are not assigned to this student or subject" });
        }

        const attendance = await Attendance.create({
            studentId,
            faculty: facultyId,
            subject,
            status,
            date: date ? new Date(date) : new Date()
        });

        res.status(201).json({ success: true, data: attendance });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.uploadMarks = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const { studentId, studentName, semester, subject, marks } = req.body;
        if (!studentId || !subject || marks === undefined) {
            return res.status(400).json({ success: false, message: "Student, subject, and marks are required" });
        }

        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" }).lean();
        const allowedStudentIds = getFacultyAllowedStudentIds(allocations, facultyId);

        if (!allowedStudentIds.includes(String(studentId))) {
            return res.status(403).json({ success: false, message: "You are not assigned to this student or subject" });
        }

        const result = await Result.create({
            studentId,
            studentName,
            semester,
            subject,
            marks: Number(marks),
            faculty: facultyId
        });

        res.status(201).json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.uploadAssignment = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const { title, description, dueDate, department, semester } = req.body;
        if (!title) {
            return res.status(400).json({ success: false, message: "Assignment title is required" });
        }

        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" }).lean();
        const allocationSubjects = allocations.map((allocation) => allocation.subject).filter(Boolean);

        const assignment = await TeachingMaterial.create({
            title,
            description,
            dueDate: dueDate ? new Date(dueDate) : undefined,
            materialType: "assignment",
            faculty: facultyId,
            subject: allocationSubjects[0] || undefined,
            department,
            semester,
            status: "active"
        });

        res.status(201).json({ success: true, data: assignment });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.uploadNotes = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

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
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createExam = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const { title, subject, examDate, totalMarks } = req.body;
        if (!title || !subject) {
            return res.status(400).json({ success: false, message: "Exam title and subject are required" });
        }

        const exam = {
            title,
            subject,
            examDate: examDate ? new Date(examDate) : new Date(),
            totalMarks: Number(totalMarks || 100),
            facultyId
        };

        res.status(201).json({ success: true, data: exam });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.applyFacultyLeave = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const { reason, fromDate, toDate } = req.body;
        if (!reason || !fromDate || !toDate) {
            return res.status(400).json({ success: false, message: "Reason and dates are required" });
        }

        const leave = await Leave.create({ facultyId, reason, fromDate, toDate, status: "pending" });
        res.status(201).json({ success: true, data: leave });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
