const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const Examination = require("../models/Examination");
const Fee = require("../models/Fee");
const Announcement = require("../models/Announcement");
const Timetable = require("../models/Timetable");
const SubjectAllocation = require("../models/SubjectAllocation");
const TransportAssignment = require("../models/TransportAssignment");
const LibraryLoan = require("../models/LibraryLoan");
const Leave = require("../models/Leave");
const { buildStudentPortalSummary } = require("../utils/studentPortalHelpers");
const { getStudentAllocationFilter } = require("../utils/academicAccess");
const { getStudentVisibleResultFilter } = require("../utils/resultVisibility");
const { getStudentAssignments } = require("../services/assignmentService");
const { submitAssignment } = require("./assignmentController");
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getAuthorizedStudentId = (req) => {
    const requestedStudentId = req.params.studentId || req.user?.studentId;
    const isAdmin = ["admin", "super_admin"].includes(req.user?.role);

    if (!isAdmin && (!req.user?.studentId || String(requestedStudentId) !== String(req.user.studentId))) {
        return null;
    }

    return requestedStudentId;
};

exports.getStudentPortalData = async (req, res) => {
    try {
        const studentId = getAuthorizedStudentId(req);
        if (req.user?.role !== "student" && !["admin", "super_admin"].includes(req.user?.role)) {
            return res.status(403).json({ success: false, message: "Only students and admins can access student portal data" });
        }
        if (!studentId) {
            return res.status(403).json({ success: false, message: "You can only access your own student portal data" });
        }

        const student = await Student.findById(studentId).lean();
        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        const studentAllocations = await SubjectAllocation.find(getStudentAllocationFilter(student._id))
            .populate("subject")
            .populate("faculty", "fullName department")
            .lean();

        const subjectNames = new Map();
        studentAllocations.forEach((allocation) => {
            const subject = allocation.subject;
            if (!subject) return;
            const subjectName = subject.subjectName || subject.subjectCode || String(subject._id || subject);
            [subject._id, subject.subjectCode, subject.subjectName].filter(Boolean).forEach((key) => {
                subjectNames.set(String(key).toLowerCase(), subjectName);
            });
        });

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const studentDepartment = String(student.department || student.course || "General").trim();
        const [attendance, results, examinations, fee, assignments, announcements, timetable, transport, libraryLoans, leaves] = await Promise.all([
            Attendance.find({ studentId: student._id }).sort({ date: -1, createdAt: -1 }).lean(),
            Result.find(getStudentVisibleResultFilter(student._id)).sort({ createdAt: -1 }).limit(10).lean(),
            Examination.find({
                department: new RegExp(`^${escapeRegex(studentDepartment)}$`, "i"),
                semester: Number(student.semester || student.year),
                section: new RegExp(`^${escapeRegex(student.section || "A")}$`, "i"),
                examDate: { $gte: today },
                status: "scheduled"
            })
                .populate("subject", "subjectName subjectCode")
                .populate("faculty", "fullName employeeId")
                .sort({ examDate: 1 }),
            Fee.findOne({ studentId: student._id }).lean(),
            getStudentAssignments(student),
            Announcement.find({
                status: "active",
                audience: { $in: ["students", "all"] },
                $and: [
                    { $or: [{ expiresAt: null }, { expiresAt: { $exists: false } }, { expiresAt: { $gte: today } }] },
                    { $or: [{ department: "" }, { department: { $exists: false } }, { department: new RegExp(`^${escapeRegex(studentDepartment)}$`, "i") }] },
                    { $or: [{ semester: null }, { semester: { $exists: false } }, { semester: Number(student.semester || student.year) }] },
                    { $or: [{ section: "A" }, { section: "All" }, { section: { $exists: false } }, { section: new RegExp(`^${escapeRegex(student.section || "A")}$`, "i") }] }
                ]
            }).sort({ priority: -1, createdAt: -1 }).limit(10),
            Timetable.find({ department: new RegExp(`^${escapeRegex(studentDepartment)}$`, "i"), semester: student.semester || student.year || 1, section: new RegExp(`^${escapeRegex(student.section || "A")}$`, "i"), status: "active" }).sort({ dayOfWeek: 1, startTime: 1 }).limit(10),
            TransportAssignment.findOne({ studentId: student._id, status: "active" }).populate("vehicleId", "vehicleNumber driverName route capacity"),
            LibraryLoan.find({ studentId: student._id, status: "issued" }).populate("bookId", "bookId title author dueAt"),
            Leave.find({ studentId: student._id }).sort({ createdAt: -1 }).limit(10)
        ]);

        const normalizeSubject = (record) => {
            const subject = String(record.subject || "General");
            return { ...record, subject: subjectNames.get(subject.toLowerCase()) || subject };
        };
        const normalizedAttendance = attendance.map(normalizeSubject);
        const normalizedResults = results.map(normalizeSubject);

        const summary = buildStudentPortalSummary({ student, attendance: normalizedAttendance, fee, results: normalizedResults, assignments, announcements });

        res.json({
            success: true,
            data: {
                student,
                summary,
                attendance: normalizedAttendance,
                results: normalizedResults,
                examinations,
                fee,
                assignments,
                announcements,
                timetable,
                transport,
                libraryLoans,
                leaves
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.submitAssignment = submitAssignment;
