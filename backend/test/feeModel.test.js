const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Fee = require("../models/Fee");
const FeeStructure = require("../models/FeeStructure");

test("fee balances recalculate without discarding paid history", async () => {
    const fee = new Fee({
        studentId: new mongoose.Types.ObjectId(),
        totalFees: 1000,
        paidFees: 300,
        dueDate: new Date("2026-12-31T23:59:59.999Z")
    });

    await fee.validate();

    assert.equal(fee.pendingFees, 700);
    assert.equal(fee.status, "Partial");
});

test("fee validation rejects total below amount already paid", async () => {
    const fee = new Fee({
        studentId: new mongoose.Types.ObjectId(),
        totalFees: 1000,
        paidFees: 1200,
        dueDate: new Date("2026-12-31T23:59:59.999Z")
    });

    await assert.rejects(fee.validate(), /Paid fees cannot exceed total fees/);
    assert.equal(fee.paidFees, 1200);
});

test("fee balances use currency precision for decimal sums", async () => {
    const fee = new Fee({
        studentId: new mongoose.Types.ObjectId(),
        totalFees: 0.3,
        paidFees: 0.1 + 0.2,
        dueDate: new Date("2026-12-31T23:59:59.999Z")
    });

    await fee.validate();

    assert.equal(fee.paidFees, 0.3);
    assert.equal(fee.pendingFees, 0);
    assert.equal(fee.status, "Paid");
});

test("fee structure validates required class and academic year fields", async () => {
    const structure = new FeeStructure({
        name: "Tuition",
        department: "Computer Science",
        semester: 3,
        academicYear: "2026-27",
        amount: 12500,
        dueDate: new Date("2026-12-31T23:59:59.999Z")
    });

    await structure.validate();
    assert.equal(structure.status, "active");
});
