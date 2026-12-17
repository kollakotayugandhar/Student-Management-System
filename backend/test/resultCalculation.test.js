const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateResult } = require("../utils/resultCalculation");

test("result grade and pass status use the examination maximum", () => {
    assert.deepEqual(calculateResult(45, 50), {
        marks: 45,
        maxMarks: 50,
        percentage: 90,
        grade: "A+",
        resultStatus: "Pass"
    });
    assert.equal(calculateResult(19, 50).resultStatus, "Fail");
});

test("result calculation rejects marks outside the maximum", () => {
    assert.throws(() => calculateResult(-1, 100), RangeError);
    assert.throws(() => calculateResult(101, 100), RangeError);
    assert.throws(() => calculateResult("invalid", 100), RangeError);
    assert.throws(() => calculateResult("", 100), RangeError);
});
