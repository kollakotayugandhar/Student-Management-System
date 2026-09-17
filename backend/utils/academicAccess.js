const normalizeIdValue = (value) => {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    return String(value);
};

const getFacultyAllowedStudentIds = (allocations = [], facultyId) => {
    const targetFacultyId = normalizeIdValue(facultyId);

    if (!targetFacultyId) {
        return [];
    }

    return [...new Set(
        (allocations || [])
            .filter((allocation) => {
                const allocFacultyId = allocation ? normalizeIdValue(allocation.faculty) : null;
                return allocFacultyId === targetFacultyId && allocation?.status !== "inactive";
            })
            .flatMap((allocation) => {
                const assignedStudents = Array.isArray(allocation.assignedStudents) ? allocation.assignedStudents : [];
                return assignedStudents.map((student) => normalizeIdValue(student?._id || student));
            })
            .filter(Boolean)
    )];
};

const getFacultyAllocationFilter = (facultyId, extra = {}) => {
    const filter = { faculty: facultyId, status: "active" };

    Object.entries(extra).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            filter[key] = value;
        }
    });

    return filter;
};

const getStudentAllocationFilter = (studentId) => ({
    assignedStudents: { $in: [studentId] },
    status: "active"
});

module.exports = {
    getFacultyAllowedStudentIds,
    getFacultyAllocationFilter,
    getStudentAllocationFilter,
    normalizeIdValue
};
