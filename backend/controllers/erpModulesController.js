const PDFDocument = require("pdfkit");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const Fee = require("../models/Fee");
const Result = require("../models/Result");
const Subject = require("../models/Subject");
const TeachingMaterial = require("../models/TeachingMaterial");
const LibraryLoan = require("../models/LibraryLoan");
const TransportAssignment = require("../models/TransportAssignment");
const ActivityLog = require("../models/ActivityLog");
const Notification = require("../models/Notification");
const { buildReportSummary } = require("../utils/erpHelpers");
const { resolveStudentForUser, userCanAccessStudent } = require("../services/studentAccessService");
const { STUDENT_RECORD_VIEW_ROLES } = require("../utils/roles");

const isAdminOrPrincipal = (role) => ["super_admin", "admin", "principal"].includes(role);

const getReportSummaryData = async () => {
    const [students, attendance, fees, results] = await Promise.all([
        Student.find({ status: "active" }).lean(),
        Attendance.find().lean(),
        Fee.find().lean(),
        Result.find().lean()
    ]);

    return buildReportSummary({ students, attendance, fees, results });
};

exports.getDepartments = async (req, res) => {
    try {
        const [subjects, faculty] = await Promise.all([
            Subject.find({ status: "active" }).lean(),
            Faculty.find({ status: { $ne: "inactive" } }).select("department fullName designation facultyRole").lean()
        ]);

        const grouped = subjects.reduce((acc, subject) => {
            const department = subject.department || "General";
            if (!acc[department]) {
                acc[department] = { name: department, subjectCount: 0, facultyCount: 0, heads: [] };
            }
            acc[department].subjectCount += 1;
            return acc;
        }, {});

        Object.keys(grouped).forEach((department) => {
            grouped[department].facultyCount = faculty.filter((item) => item.department === department).length;
            grouped[department].heads = faculty.filter((item) => item.department === department).slice(0, 3).map((item) => item.fullName);
        });

        res.json({ success: true, data: Object.values(grouped) });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAssignments = async (req, res) => {
    try {
        const assignments = await TeachingMaterial.find({ materialType: "assignment", status: "active" })
            .populate("faculty", "fullName employeeId department")
            .sort({ dueDate: 1, createdAt: -1 });

        res.json({ success: true, data: assignments });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getLibraryStatus = async (req, res) => {
    try {
        const role = req.user?.role;
        let studentFilter = {};
        if (role === "student") {
            const student = await resolveStudentForUser(req.user);
            if (!student) return res.status(403).json({ success: false, message: "Student profile not found" });
            studentFilter = { studentId: student._id };
        } else if (!STUDENT_RECORD_VIEW_ROLES.includes(role)) {
            return res.status(403).json({ success: false, message: "Library record access denied" });
        }

        const loans = await LibraryLoan.find({
            status: "issued",
            ...studentFilter
        })
            .populate("studentId", "name rollNumber course year section hostelStatus")
            .populate("bookId", "bookId title author")
            .sort({ dueAt: 1 })
            .lean();

        const data = loans.map((loan) => ({
            _id: loan._id,
            studentId: loan.studentId,
            studentName: loan.studentId?.name || "Student record unavailable",
            rollNumber: loan.studentId?.rollNumber || "-",
            course: loan.studentId?.course || "-",
            year: loan.studentId?.year || "-",
            section: loan.studentId?.section || "-",
            book: loan.bookId,
            hostelStatus: loan.studentId?.hostelStatus || "Not assigned",
            dueDate: loan.dueAt,
            status: loan.status
        }));

        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getHostelStatus = async (req, res) => {
    try {
        const role = req.user?.role;
        let filter = { status: "active" };
        if (role === "student") {
            const student = await resolveStudentForUser(req.user);
            if (!student) return res.status(403).json({ success: false, message: "Student profile not found" });
            filter._id = student._id;
        } else if (!STUDENT_RECORD_VIEW_ROLES.includes(role) && role !== "warden") {
            return res.status(403).json({ success: false, message: "Hostel record access denied" });
        }

        const students = await Student.find(filter).select("name rollNumber hostelStatus roomNumber").lean();
        res.json({ success: true, data: students });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getTransportStatus = async (req, res) => {
    try {
        const role = req.user?.role;
        let studentFilter = {};
        if (role === "student") {
            const student = await resolveStudentForUser(req.user);
            if (!student) return res.status(403).json({ success: false, message: "Student profile not found" });
            studentFilter = { studentId: student._id };
        } else if (!STUDENT_RECORD_VIEW_ROLES.includes(role)) {
            return res.status(403).json({ success: false, message: "Transport record access denied" });
        }

        const assignments = await TransportAssignment.find({
            status: "active",
            ...studentFilter
        })
            .populate("studentId", "name rollNumber course year section department")
            .populate("vehicleId", "vehicleNumber driverName route capacity")
            .lean();
        res.json({ success: true, data: assignments });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getParentPortal = async (req, res) => {
    try {
        const { studentId } = req.params;
        if (!await userCanAccessStudent(req.user, studentId)) {
            return res.status(403).json({ success: false, message: "You can only view authorized student records" });
        }

        const student = await Student.findById(studentId).lean();

        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        const attendance = await Attendance.find({ studentId: student._id }).sort({ createdAt: -1 }).limit(6);
        const fee = await Fee.findOne({ studentId: student._id }).lean();
        const results = await Result.find({ studentId: student._id }).sort({ createdAt: -1 }).limit(6);

        res.json({
            success: true,
            data: {
                student,
                attendance,
                fee,
                results
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getReports = async (req, res) => {
    try {
        const data = await getReportSummaryData();
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.downloadReportPdf = async (req, res) => {
    try {
        const reportData = await getReportSummaryData();
        res.json({ success: true, data: reportData });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.generateReportPdf = async (req, res) => {
    try {
        const reportData = await getReportSummaryData();

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", "attachment; filename=college-erp-report.pdf");

        const doc = new PDFDocument({ margin: 40 });
        doc.pipe(res);
        doc.fontSize(20).text("College ERP Summary Report", { align: "center" });
        doc.moveDown();
        doc.fontSize(12);
        doc.text(`Students: ${reportData.totalStudents || 0}`);
        doc.text(`Attendance Records: ${reportData.totalAttendanceRecords || 0}`);
        doc.text(`Present: ${reportData.present || 0}`);
        doc.text(`Absent: ${reportData.absent || 0}`);
        doc.text(`Pending Fees: ${reportData.pendingFees || 0}`);
        doc.text(`Results Count: ${reportData.resultsCount || 0}`);
        doc.end();
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.downloadReportCsv = async (req, res) => {
    try {
        const reportData = await getReportSummaryData();
        const rows = [
            ["Metric", "Value"],
            ["Total Students", reportData.totalStudents || 0],
            ["Attendance Records", reportData.totalAttendanceRecords || 0],
            ["Present", reportData.present || 0],
            ["Absent", reportData.absent || 0],
            ["Pending Fees", reportData.pendingFees || 0],
            ["Results Count", reportData.resultsCount || 0],
            ["Attendance Rate", `${reportData.attendanceRate || 0}%`]
        ];

        const csv = rows.map((row) => row.join(",")).join("\n");
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", "attachment; filename=college-erp-report.csv");
        res.send(csv);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.generateQrAttendance = async (req, res) => {
    try {
        if (!["admin", "super_admin", "principal"].includes(req.user?.role)) {
            return res.status(403).json({ success: false, message: "Only administrators can create QR attendance records" });
        }

        const { studentId } = req.body;
        if (!studentId) {
            return res.status(400).json({ success: false, message: "Student ID is required" });
        }

        const student = await Student.findById(studentId);
        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        const attendance = await Attendance.create({
            studentId,
            status: "Present",
            subject: "QR Check-in",
            month: new Date().toLocaleString("en-US", { month: "long" }),
            year: new Date().getFullYear(),
            totalClasses: 1,
            attendedClasses: 1,
            date: new Date()
        });

        res.status(201).json({ success: true, data: { attendance, student } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getCertificates = async (req, res) => {
    try {
        const { studentId } = req.params;
        if (!await userCanAccessStudent(req.user, studentId)) {
            return res.status(403).json({ success: false, message: "You can only access authorized student records" });
        }

        const student = await Student.findById(studentId).lean();
        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        res.json({
            success: true,
            data: {
                studentName: student.name,
                rollNumber: student.rollNumber,
                course: student.course,
                certificateType: "Completion Certificate",
                issueDate: new Date().toISOString().slice(0, 10)
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getHallTickets = async (req, res) => {
    try {
        const { studentId } = req.params;
        if (!await userCanAccessStudent(req.user, studentId)) {
            return res.status(403).json({ success: false, message: "You can only access authorized student records" });
        }

        const student = await Student.findById(studentId).lean();
        if (!student) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        res.json({
            success: true,
            data: {
                studentName: student.name,
                rollNumber: student.rollNumber,
                course: student.course,
                examCenter: "Main Examination Hall",
                examDate: new Date().toISOString().slice(0, 10)
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getActivityLogs = async (req, res) => {
    try {
        const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(20).lean();
        const notifications = await Notification.find().sort({ createdAt: -1 }).limit(20).lean();
        res.json({ success: true, data: [...logs, ...notifications] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getModuleSummary = async (req, res) => {
    try {
        const [students, attendance, fees, results, assignments] = await Promise.all([
            Student.countDocuments({ status: "active" }),
            Attendance.countDocuments(),
            Fee.countDocuments(),
            Result.countDocuments(),
            TeachingMaterial.countDocuments({ materialType: "assignment", status: "active" })
        ]);

        res.json({
            success: true,
            data: {
                students,
                attendance,
                fees,
                results,
                assignments
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getProtectedReportSummary = async (req, res) => {
    if (!isAdminOrPrincipal(req.user?.role)) {
        return res.status(403).json({ success: false, message: "Only principal or admin can access reports" });
    }

    return exports.getReports(req, res);
};

exports.getProtectedModuleSummary = async (req, res) => {
    if (!isAdminOrPrincipal(req.user?.role)) {
        return res.status(403).json({ success: false, message: "Only principal or admin can access module summary" });
    }

    return exports.getModuleSummary(req, res);
};

exports.getProtectedAssignments = async (req, res) => {
    if (!isAdminOrPrincipal(req.user?.role)) {
        return res.status(403).json({ success: false, message: "Only principal or admin can access assignments" });
    }

    return exports.getAssignments(req, res);
};
