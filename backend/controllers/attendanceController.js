const Attendance = require("../models/Attendance");
const mongoose = require("mongoose");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const SubjectAllocation = require("../models/SubjectAllocation");
const { resolveStudentForUser } = require("../services/studentAccessService");
const { createNotification } = require("../services/notificationService");
const { getFacultyAllowedStudentIds, getFacultyAllocationFilter, getStudentAllocationFilter } = require("../utils/academicAccess");

const isFacultyAccessRole = (role) => ["faculty", "language_teacher", "lab_assistant", "hod", "principal"].includes(role);
const privilegedRoles = ["super_admin", "admin", "principal"];

const toDateKey = (value) => {
    if (!value) return new Date().toISOString().slice(0, 10);
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime())) return null;
    return date.toISOString().slice(0, 10);
};

const toStoredDate = (dateKey) => new Date(`${dateKey}T00:00:00.000Z`);
const attendanceLookup = (studentId, subject, dateKey) => {
    const start = toStoredDate(dateKey);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return {
        studentId,
        subject,
        $or: [
            { dateKey },
            { date: { $gte: start, $lt: end } }
        ]
    };
};

const resolveFaculty = async (facultyId) => {
    if (!facultyId) return null;
    const query = mongoose.Types.ObjectId.isValid(facultyId)
        ? { $or: [{ _id: facultyId }, { employeeId: String(facultyId) }] }
        : { employeeId: String(facultyId) };
    return Faculty.findOne(query);
};

const resolveStudent = async (studentId) => {
    const query = mongoose.Types.ObjectId.isValid(studentId)
        ? { $or: [{ _id: studentId }, { studentId: String(studentId) }, { rollNumber: String(studentId) }] }
        : { $or: [{ studentId: String(studentId) }, { rollNumber: String(studentId) }] };
    return Student.findOne(query);
};

const findFacultyAllocation = async (facultyId, { allocationId, subject, className, section } = {}) => {
    const allocations = await SubjectAllocation.find({
        ...getFacultyAllocationFilter(facultyId),
        ...(allocationId ? { _id: allocationId } : {}),
        ...(className ? { className } : {}),
        ...(section ? { section: String(section).toUpperCase() } : {})
    }).populate("subject", "subjectName subjectCode").lean();

    return allocations.find((allocation) => {
        if (!subject) return true;
        const subjectValue = allocation.subject?.subjectName || allocation.subject?.subjectCode || String(allocation.subject?._id || allocation.subject);
        return String(subjectValue).toLowerCase() === String(subject).toLowerCase();
    }) || null;
};

const assertFacultyCanMark = async (req, facultyId, studentId, options) => {
    if (isFacultyAccessRole(req.user?.role) && String(req.user?.facultyId) !== String(facultyId)) {
        throw Object.assign(new Error("You can only mark attendance for your own faculty account"), { statusCode: 403 });
    }

    const allocation = await findFacultyAllocation(facultyId, options);
    if (!allocation) {
        throw Object.assign(new Error("You are not assigned to this subject or class"), { statusCode: 403 });
    }

    const allowedStudentIds = getFacultyAllowedStudentIds([allocation], facultyId);
    if (!allowedStudentIds.includes(String(studentId))) {
        throw Object.assign(new Error("You are not assigned to this student or class"), { statusCode: 403 });
    }

    return allocation;
};

// MARK ATTENDANCE
const markAttendance = async (req, res) => {

    try {
        if (req.user?.role === "student") {
            return res.status(403).json({ message: "Students cannot mark attendance" });
        }

        const {
            studentId,
            status = "Present",
            subject = "General",
            totalClasses,
            attendedClasses,
            month,
            year,
            facultyId,
            allocationId,
            date,
            className,
            section
        } = req.body;

        if (!studentId) {
            return res.status(400).json({ message: "Student is required" });
        }

        const dateKey = toDateKey(date);
        if (!dateKey) return res.status(400).json({ message: "A valid attendance date is required" });

        const requestedFacultyId = facultyId || req.user?.facultyId;
        const student = await resolveStudent(studentId);
        const faculty = requestedFacultyId ? await resolveFaculty(requestedFacultyId) : null;
        if (!student) return res.status(404).json({ message: "Student not found" });

        let allocation = null;
        if (req.user && isFacultyAccessRole(req.user.role)) {
            if (!faculty) return res.status(403).json({ message: "Faculty identity not found" });
            allocation = await assertFacultyCanMark(req, faculty._id, student._id, { allocationId, subject, className, section });
        } else if (faculty) {
            allocation = await findFacultyAllocation(faculty._id, { allocationId, subject, className, section });
        }

        const attendance = await Attendance.findOneAndUpdate(
            attendanceLookup(student._id, subject, dateKey),
            {
                $set: {
                    faculty: faculty?._id,
                    allocation: allocation?._id || allocationId || undefined,
                    className: className || allocation?.className || student.course || "",
                    section: String(section || allocation?.section || student.section || "A").toUpperCase(),
                    status,
                    date: toStoredDate(dateKey),
                    dateKey,
                    month: toStoredDate(dateKey).toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
                    year: Number(dateKey.slice(0, 4))
                },
                $setOnInsert: {
                    studentId: student._id,
                    subject
                }
            },
            { returnDocument: "after", upsert: true, runValidators: true }
        );

        await createNotification({
            studentId: student?._id,
            studentName: student?.name || "Student",
            facultyId: faculty?._id,
            facultyName: faculty?.fullName || req.user?.name || "",
            title: "Attendance submitted",
            activityType: "Attendance Submission",
            message: `${faculty?.fullName || req.user?.name || "Faculty"} submitted ${subject} attendance for ${student?.name || "a student"} as ${attendance.status}.`,
            actorRole: req.user?.role || "system",
            category: "attendance",
            recipientRole: "admin"
        });

        res.json(attendance);

    } catch (error) {
        res.status(error.statusCode || 500).json({ message: error.message });
    }
};

const getAttendanceRoster = async (req, res) => {
    try {
        const faculty = await resolveFaculty(req.query.facultyId || req.user?.facultyId);
        if (!faculty) return res.status(400).json({ message: "Faculty identity not found" });
        if (isFacultyAccessRole(req.user?.role) && String(req.user.facultyId) !== String(faculty._id)) {
            return res.status(403).json({ message: "You can only view your own faculty roster" });
        }

        const filter = getFacultyAllocationFilter(faculty._id, {
            section: req.query.section ? String(req.query.section).toUpperCase() : undefined,
            className: req.query.className,
            _id: req.query.allocationId
        });
        const allocations = await SubjectAllocation.find(filter)
            .populate("subject", "subjectName subjectCode")
            .populate("assignedStudents", "name rollNumber studentId course year section department")
            .lean();

        const studentMap = new Map();
        allocations.forEach((allocation) => (allocation.assignedStudents || []).forEach((student) => studentMap.set(String(student._id), student)));
        const dateKey = toDateKey(req.query.date);
        const subject = req.query.subject;
        const dayStart = toStoredDate(dateKey);
        const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
        const attendance = await Attendance.find({
            studentId: { $in: [...studentMap.keys()] },
            ...(subject ? { subject } : {}),
            $or: [{ dateKey }, { date: { $gte: dayStart, $lt: dayEnd } }]
        }).lean();

        res.json({
            date: dateKey,
            allocations,
            students: [...studentMap.values()],
            attendance
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const markBulkAttendance = async (req, res) => {
    try {
        if (req.user?.role === "student") {
            return res.status(403).json({ message: "Students cannot mark attendance" });
        }
        const { facultyId, allocationId, subject, className, section, date, records = [] } = req.body;
        const faculty = await resolveFaculty(facultyId || req.user?.facultyId);
        const dateKey = toDateKey(date);
        if (!faculty || !dateKey || !subject || !records.length) {
            return res.status(400).json({ message: "Faculty, subject, date, and attendance records are required" });
        }

        const saved = [];
        for (const record of records) {
            const student = await resolveStudent(record.studentId);
            if (!student) return res.status(404).json({ message: `Student not found: ${record.studentId}` });
            const allocation = await assertFacultyCanMark(req, faculty._id, student._id, { allocationId, subject, className, section });
            const attendance = await Attendance.findOneAndUpdate(
                attendanceLookup(student._id, subject, dateKey),
                {
                    $set: {
                        faculty: faculty._id,
                        allocation: allocation._id,
                        className: className || allocation.className || student.course || "",
                        section: String(section || allocation.section || student.section || "A").toUpperCase(),
                        status: record.status === "Absent" ? "Absent" : "Present",
                        date: toStoredDate(dateKey),
                        dateKey,
                        month: toStoredDate(dateKey).toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
                        year: Number(dateKey.slice(0, 4))
                    },
                    $setOnInsert: { studentId: student._id, subject }
                },
                { returnDocument: "after", upsert: true, runValidators: true }
            );
            saved.push(attendance);
        }

        res.json({ date: dateKey, records: saved });
    } catch (error) {
        res.status(error.statusCode || 500).json({ message: error.message });
    }
};

// GET ALL ATTENDANCE
const getAttendance = async (req, res) => {

    try {

        const { studentId, facultyId, subject, month, year, date, dateKey } = req.query;
        const filter = {};
        const userRole = req.user?.role;

        if (userRole === "student") {
            const student = await resolveStudent(req.user.studentId);
            if (!student) return res.status(403).json({ message: "Student profile not found" });
            filter.studentId = student._id;
        }

        if (isFacultyAccessRole(userRole) && facultyId && String(facultyId) !== String(req.user.facultyId)) {
            return res.status(403).json({ message: "You can only view your own faculty attendance records" });
        }

        if (studentId && userRole !== "student") {
            filter.studentId = studentId;
        }

        if (facultyId) {
            filter.faculty = facultyId;
        }

        if (subject) {
            filter.subject = subject;
        }

        if (month) {
            filter.month = month;
        }

        if (year) {
            filter.year = Number(year);
        }

        if (date || dateKey) {
            filter.dateKey = toDateKey(date || dateKey);
        }

        if (isFacultyAccessRole(userRole)) {
            const facultyIdFromUser = req.user.facultyId;
            if (!facultyIdFromUser) {
                return res.status(403).json({ message: "Faculty identity not found" });
            }

            const allowedStudentIds = getFacultyAllowedStudentIds(
                await SubjectAllocation.find({ faculty: facultyIdFromUser, status: "active" }).lean(),
                facultyIdFromUser
            );
            if (studentId && !allowedStudentIds.includes(String(studentId))) {
                return res.status(403).json({ message: "You are not assigned to this student" });
            }

            filter.studentId = studentId || { $in: allowedStudentIds.length ? allowedStudentIds : [null] };
            filter.faculty = facultyIdFromUser;
        } else if (userRole && !["super_admin", "admin", "principal", "accountant", "student"].includes(userRole)) {
            const student = await resolveStudentForUser(req.user);
            if (!student) {
                return res.status(403).json({ message: "Student profile not found" });
            }
            filter.studentId = student._id;
        }

        const data = await Attendance.find(filter)
            .populate("studentId")
            .populate("faculty", "fullName employeeId department")
            .sort({ date: -1 });
        res.json(data);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ATTENDANCE STATS (OPTIONAL)
const getAttendanceStats = async (req, res) => {

    try {

        const data = await Attendance.aggregate([
            {
                $group: {
                    _id: "$studentId",
                    total: { $sum: 1 },
                    present: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "Present"] }, 1, 0]
                        }
                    },
                    absent: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "Absent"] }, 1, 0]
                        }
                    },
                    leave: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "Leave"] }, 1, 0]
                        }
                    }
                }
            }
        ]);

        res.json(data);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    markAttendance,
    getAttendanceRoster,
    markBulkAttendance,
    getAttendance,
    getAttendanceStats
};
