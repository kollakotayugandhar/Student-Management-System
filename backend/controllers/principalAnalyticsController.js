const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const Attendance = require("../models/Attendance");
const Fee = require("../models/Fee");
const Result = require("../models/Result");
const AdmissionApplication = require("../models/AdmissionApplication");
const PlacementOutcome = require("../models/PlacementOutcome");
const { getPublishedResultFilter } = require("../utils/resultVisibility");

exports.getPrincipalAnalytics = async (req, res) => {
    try {
        const [students, faculty, attendance, fees, results, admissions, placements] = await Promise.all([
            Student.find({ status: "active" }).lean(),
            Faculty.find({ status: "active" }).lean(),
            Attendance.find().lean(),
            Fee.find().lean(),
            Result.find(getPublishedResultFilter()).lean(),
            AdmissionApplication.find().lean(),
            PlacementOutcome.find().lean()
        ]);

        const present = attendance.filter((entry) => `${entry.status || ""}`.toLowerCase() === "present").length;
        const absent = attendance.length - present;
        const totalFees = fees.reduce((sum, fee) => sum + Number(fee.amount || fee.totalFees || 0), 0);
        const paidFees = fees.reduce((sum, fee) => sum + Number(fee.paidAmount || fee.paidFees || 0), 0);
        const pendingFees = Math.max(0, totalFees - paidFees);
        const passCount = results.filter((entry) => `${entry.resultStatus || "Pass"}`.toLowerCase() === "pass").length;
        const failCount = results.length - passCount;
        const placedCount = placements.filter((item) =>
            ["Placed", "Offer Received"].includes(item.status)
        ).length;
        const interviewCount = placements.filter((item) =>
            item.status === "Interview Scheduled"
        ).length;

        const departmentPerformance = faculty.reduce((acc, member) => {
            const key = member.department || "General";
            if (!acc[key]) acc[key] = { name: key, facultyCount: 0, studentCount: 0 };
            acc[key].facultyCount += 1;
            return acc;
        }, {});

        Object.values(departmentPerformance).forEach((item) => {
            item.studentCount = students.filter((student) =>
                [student.department, student.course].includes(item.name)
            ).length;
        });

        res.json({
            success: true,
            data: {
                students: students.length,
                faculty: faculty.length,
                attendanceRecords: attendance.length,
                present,
                absent,
                totalFees,
                paidFees,
                pendingFees,
                results: results.length,
                passCount,
                failCount,
                admissions: admissions.length,
                departmentPerformance: Object.values(departmentPerformance),
                placementStats: [
                    { name: "Placed", value: placedCount },
                    { name: "In Progress", value: interviewCount }
                ]
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
