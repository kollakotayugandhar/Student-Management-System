const test = require("node:test");
const assert = require("node:assert/strict");
const { assertFacultyPortalAccess } = require("../controllers/facultyPortalController");

const facultyRecord = { _id: "faculty-1" };

test("faculty can access only the faculty record linked to their account", () => {
    assert.doesNotThrow(() => assertFacultyPortalAccess(
        { role: "faculty", facultyId: "faculty-1" },
        facultyRecord
    ));

    assert.throws(
        () => assertFacultyPortalAccess({ role: "faculty", facultyId: "faculty-2" }, facultyRecord),
        { statusCode: 403 }
    );
});

test("non-faculty roles cannot access faculty portal operations", () => {
    assert.throws(
        () => assertFacultyPortalAccess({ role: "student", studentId: "student-1" }, facultyRecord),
        { statusCode: 403 }
    );
});

test("administrators can access faculty records for management", () => {
    assert.doesNotThrow(() => assertFacultyPortalAccess({ role: "admin" }, facultyRecord));
});
