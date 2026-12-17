const test = require("node:test");
const assert = require("node:assert/strict");
const { getStudentVisibleResultFilter } = require("../utils/resultVisibility");

test("student result filter returns published results and legacy records only", () => {
    assert.deepEqual(getStudentVisibleResultFilter("student-1"), {
        studentId: "student-1",
        $or: [
            { isPublished: true },
            { isPublished: { $exists: false }, examination: { $exists: false } }
        ]
    });
});
