const buildStudentPortalSummary = ({ student, attendance = [], fee = null, results = [], assignments = [], announcements = [] }) => {
    const attendanceRecords = attendance.length;
    const presentCount = attendance.filter((record) => {
        const status = `${record.status || ""}`.toLowerCase();
        return status === "present" || status === "p";
    }).length;
    const absentCount = attendance.length - presentCount;

    const subjectTotals = attendance.reduce((totals, record) => {
        const subject = record.subject || "General";
        if (!totals[subject]) totals[subject] = { subject, totalClasses: 0, presentCount: 0, absentCount: 0 };
        totals[subject].totalClasses += 1;
        if (`${record.status || ""}`.toLowerCase() === "present") totals[subject].presentCount += 1;
        else totals[subject].absentCount += 1;
        return totals;
    }, {});

    const subjectAttendance = Object.values(subjectTotals).map((item) => ({
        ...item,
        percentage: item.totalClasses > 0 ? Math.round((item.presentCount / item.totalClasses) * 100) : 0
    }));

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
        absentCount,
        totalClasses: attendanceRecords,
        subjectAttendance,
        attendanceWarning: attendanceRecords > 0 && presentCount / attendanceRecords < 0.7,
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
