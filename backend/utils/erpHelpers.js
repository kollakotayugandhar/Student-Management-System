const buildReportSummary = ({ students = [], attendance = [], fees = [], results = [] }) => {
    const totalStudents = students.length;
    const totalAttendanceRecords = attendance.length;
    const present = attendance.filter((entry) => entry.status === "Present").length;
    const absent = attendance.filter((entry) => entry.status === "Absent").length;
    const pendingFees = fees.reduce((sum, fee) => sum + Number(fee.pendingFees || fee.pendingAmount || 0), 0);
    const resultsCount = results.length;

    return {
        totalStudents,
        totalAttendanceRecords,
        present,
        absent,
        pendingFees,
        resultsCount,
        attendanceRate: totalAttendanceRecords > 0 ? Number(((present / totalAttendanceRecords) * 100).toFixed(1)) : 0
    };
};

const buildEnterpriseModuleSummary = ({
    placements = [],
    events = [],
    alumni = [],
    employees = [],
    books = [],
    rooms = [],
    vehicles = []
}) => ({
    totalPlacements: placements.length,
    totalEvents: events.length,
    totalAlumni: alumni.length,
    totalEmployees: employees.length,
    totalBooks: books.length,
    totalRooms: rooms.length,
    totalVehicles: vehicles.length,
    totalModules: [placements, events, alumni, employees, books, rooms, vehicles].filter((group) => group.length > 0).length
});

module.exports = {
    buildReportSummary,
    buildEnterpriseModuleSummary
};
