const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidTimeRange, timeRangesOverlap } = require("../utils/timetableValidation");

test("timetable validation accepts valid forward HH:mm intervals only", () => {
    assert.equal(isValidTimeRange("09:00", "10:00"), true);
    assert.equal(isValidTimeRange("09:00", "09:00"), false);
    assert.equal(isValidTimeRange("10:00", "09:00"), false);
    assert.equal(isValidTimeRange("24:00", "25:00"), false);
});

test("timetable overlap treats adjacent sessions as non-conflicting", () => {
    assert.equal(timeRangesOverlap("09:00", "10:00", "09:30", "10:30"), true);
    assert.equal(timeRangesOverlap("09:00", "10:00", "10:00", "11:00"), false);
    assert.equal(timeRangesOverlap("invalid", "10:00", "09:00", "11:00"), false);
});
