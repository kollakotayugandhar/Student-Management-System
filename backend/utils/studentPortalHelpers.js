const buildStudentPortalSummary = ({ student, attendance = [], fee = null, results = [], assignments = [], announcements = [] }) => {
    const attendanceRecords = attendance.length;
    const presentCount = attendance.filter((record) => {
        const status = `${record.status || ""}`.toLowerCase();
        return status === "present" || status === "p";
    }).length;

    const attendancePercentage = attendanceRecords > 0
        ? Math.round((presentCount / attendanceRecords) * 100)
        : 0;

    const pendingFees = Number(fee?.pendingFees || 0);
    const feeStatus = pendingFees > 0 ? "Pending" : "Cleared";

    const latestResult = results[0] || null;
    const nextAssignment = assignments.find((assignment) => assignment?.dueDate) || assignments[0] || null;
    const unreadAnnouncements = announcements.filter((announcement) => !announcement?.readAt).length;

    return {
        studentName: student?.name || "Student",
        attendancePercentage,
        attendanceRecords,
        presentCount,
        feeStatus,
        pendingFees,
        latestResult,
        nextAssignment,
        unreadAnnouncements
    };
};

module.exports = {
    buildStudentPortalSummary
};
