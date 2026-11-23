const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const Fee = require("../models/Fee");
const TeachingMaterial = require("../models/TeachingMaterial");
const AssignmentSubmission = require("../models/AssignmentSubmission");
const Announcement = require("../models/Announcement");
const Timetable = require("../models/Timetable");
const SubjectAllocation = require("../models/SubjectAllocation");
const TransportAssignment = require("../models/TransportAssignment");
const LibraryLoan = require("../models/LibraryLoan");
const Leave = require("../models/Leave");
const { buildStudentPortalSummary } = require("../utils/studentPortalHelpers");
const { getStudentAllocationFilter } = require("../utils/academicAccess");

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

        const studentSubjectIds = studentAllocations.map((allocation) => allocation.subject?._id || allocation.subject).filter(Boolean);
        const studentFacultyIds = studentAllocations.map((allocation) => allocation.faculty?._id || allocation.faculty).filter(Boolean);
        const subjectNames = new Map();
        studentAllocations.forEach((allocation) => {
            const subject = allocation.subject;
            if (!subject) return;
            const subjectName = subject.subjectName || subject.subjectCode || String(subject._id || subject);
            [subject._id, subject.subjectCode, subject.subjectName].filter(Boolean).forEach((key) => {
                subjectNames.set(String(key).toLowerCase(), subjectName);
            });
        });

        const [attendance, results, fee, assignments, announcements, timetable, transport, libraryLoans, leaves] = await Promise.all([
            Attendance.find({ studentId: student._id }).sort({ date: -1, createdAt: -1 }).lean(),
            Result.find({ studentId: student._id }).sort({ createdAt: -1 }).limit(10).lean(),
            Fee.findOne({ studentId: student._id }).lean(),
            TeachingMaterial.find({
                status: "active",
                $or: [
                    { faculty: { $in: studentFacultyIds } },
                    { subject: { $in: studentSubjectIds } },
                    { department: student.course || "General" }
                ]
            }).sort({ dueDate: 1, createdAt: -1 }).limit(8),
            Announcement.find({ status: "active" }).sort({ createdAt: -1 }).limit(10),
            Timetable.find({ department: student.department || student.course || "General", semester: student.semester || student.year || 1, section: student.section || "A", status: "active" }).sort({ dayOfWeek: 1, startTime: 1 }).limit(10),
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

exports.submitAssignment = async (req, res) => {
    try {
        const studentId = getAuthorizedStudentId(req);
        if (req.user?.role !== "student" && !["admin", "super_admin"].includes(req.user?.role)) {
            return res.status(403).json({ success: false, message: "Only students and admins can submit student portal assignments" });
        }
        if (!studentId) {
            return res.status(403).json({ success: false, message: "You can only submit assignments for your own student account" });
        }

        const { assignmentId, note } = req.body;
        if (!assignmentId) {
            return res.status(400).json({ success: false, message: "Assignment ID is required" });
        }

        const student = await Student.findOne({ _id: studentId, status: "active" });
        if (!student) {
            return res.status(404).json({ success: false, message: "Active student profile not found" });
        }

        const assignment = await TeachingMaterial.findOne({ _id: assignmentId, materialType: "assignment", status: "active" });
        if (!assignment) {
            return res.status(404).json({ success: false, message: "Assignment not found" });
        }

        const matchesStudent = (!assignment.department || assignment.department === student.department || assignment.department === student.course) &&
            (!assignment.semester || Number(assignment.semester) === Number(student.semester || student.year)) &&
            (!assignment.section || String(assignment.section).toUpperCase() === String(student.section || "A").toUpperCase());
        if (!matchesStudent) {
            return res.status(403).json({ success: false, message: "This assignment is not assigned to your class" });
        }

        const submission = await AssignmentSubmission.findOneAndUpdate(
            { studentId: student._id, assignmentId: assignment._id },
            { $set: { note: String(note || ""), status: "submitted", submittedAt: new Date() } },
            { returnDocument: "after", upsert: true, runValidators: true }
        );

        res.json({ success: true, message: "Assignment submitted successfully", data: submission });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
