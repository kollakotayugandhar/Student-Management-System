const test = require("node:test");
const assert = require("node:assert/strict");
const { getStudentAssignmentFilter } = require("../services/assignmentService");

test("student assignment lookup is restricted to their allocations and legacy class", () => {
    const filter = getStudentAssignmentFilter({
        department: "Computer Science",
        semester: 3,
        section: "B"
    }, ["allocation-1"]);

    assert.deepEqual(filter.$or[0], { allocation: { $in: ["allocation-1"] } });
    const legacy = filter.$or[1];
    assert.equal(legacy.allocation.$exists, false);
    assert.equal(legacy.department.test("computer science"), true);
    assert.equal(legacy.department.test("Electrical"), false);
    assert.equal(legacy.semester, 3);
    assert.equal(legacy.section.test("b"), true);
    assert.equal(legacy.section.test("A"), false);
});

test("students without class identity cannot receive broad legacy assignments", () => {
    assert.equal(getStudentAssignmentFilter({ department: "", semester: null }, []), null);
});
