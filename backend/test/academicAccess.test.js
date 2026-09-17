const test = require("node:test");
const assert = require("node:assert/strict");

const {
    getFacultyAllowedStudentIds,
    getFacultyAllocationFilter,
    getStudentAllocationFilter
} = require("../utils/academicAccess");

test("faculty access is scoped to assigned students and subject allocations", () => {
    const allocations = [
        {
            _id: "alloc-1",
            faculty: "faculty-1",
            subject: "subject-1",
            department: "CSE",
            semester: 3,
            section: "A",
            assignedStudents: ["student-1", "student-2"],
            status: "active"
        },
        {
            _id: "alloc-2",
            faculty: "faculty-2",
            subject: "subject-2",
            department: "CSE",
            semester: 3,
            section: "B",
            assignedStudents: ["student-3"],
            status: "active"
        }
    ];

    assert.deepEqual(getFacultyAllowedStudentIds(allocations, "faculty-1"), ["student-1", "student-2"]);
    assert.deepEqual(getFacultyAllocationFilter("faculty-1", { subject: "subject-1" }), {
        faculty: "faculty-1",
        subject: "subject-1",
        status: "active"
    });
    assert.deepEqual(getStudentAllocationFilter("student-1"), {
        assignedStudents: { $in: ["student-1"] },
        status: "active"
    });
});
