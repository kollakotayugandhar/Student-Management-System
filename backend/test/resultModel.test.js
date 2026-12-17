const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Result = require("../models/Result");

test("result documents calculate percentage and grade using examination maximum", async () => {
    const result = new Result({
        studentId: new mongoose.Types.ObjectId(),
        subject: "Algorithms",
        examination: new mongoose.Types.ObjectId(),
        marks: 45,
        maxMarks: 50
    });

    await result.validate();

    assert.equal(result.percentage, 90);
    assert.equal(result.grade, "A+");
    assert.equal(result.resultStatus, "Pass");
    assert.equal(result.isPublished, false);
});
