const test = require("node:test");
const assert = require("node:assert/strict");
const { parseFeeAmount, parseFeeDueDate } = require("../utils/feeHelpers");

test("fee amounts accept valid currency precision only", () => {
    assert.equal(parseFeeAmount("1250.5"), 1250.5);
    assert.equal(parseFeeAmount("1250.567"), null);
    assert.equal(parseFeeAmount("-1"), null);
    assert.equal(parseFeeAmount(""), null);
});

test("date-only fee deadlines include the full selected day", () => {
    assert.equal(parseFeeDueDate("2026-12-17").toISOString(), "2026-12-17T23:59:59.999Z");
    assert.equal(parseFeeDueDate("2026-02-31"), null);
    assert.equal(parseFeeDueDate("not-a-date"), null);
});
