const test = require("node:test");
const assert = require("node:assert/strict");
const { buildReportSummary } = require("../utils/erpHelpers");

test("buildReportSummary calculates attendance and fee summary", () => {
    const summary = buildReportSummary({
        students: [{ id: 1 }, { id: 2 }],
        attendance: [{ status: "Present" }, { status: "Absent" }],
        fees: [{ pendingFees: 200 }, { pendingFees: 350 }],
        results: [{ id: 1 }]
    });

    assert.equal(summary.totalStudents, 2);
    assert.equal(summary.present, 1);
    assert.equal(summary.absent, 1);
    assert.equal(summary.pendingFees, 550);
    assert.equal(summary.resultsCount, 1);
});
