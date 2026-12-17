const test = require("node:test");
const assert = require("node:assert/strict");
const { parseAssignmentDueDate } = require("../utils/assignmentHelpers");

test("date-only assignment deadlines remain open through the selected day", () => {
    assert.equal(
        parseAssignmentDueDate("2026-12-17").toISOString(),
        "2026-12-17T23:59:59.999Z"
    );
});

test("assignment deadlines reject invalid dates and support timestamps", () => {
    assert.equal(parseAssignmentDueDate("2026-02-31"), null);
    assert.equal(parseAssignmentDueDate("not-a-date"), null);
    assert.equal(parseAssignmentDueDate(0), null);
    assert.equal(parseAssignmentDueDate(""), undefined);
    assert.equal(
        parseAssignmentDueDate("2026-12-17T11:30:00.000Z").toISOString(),
        "2026-12-17T11:30:00.000Z"
    );
});
