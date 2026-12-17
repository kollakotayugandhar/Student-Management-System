const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const { buildPaymentSettlementPipeline, isValidRazorpaySignature } = require("../utils/feePaymentHelpers");

test("payment signatures must match the order and payment pair", () => {
    const secret = "local-test-secret";
    const orderId = "order_test_123";
    const paymentId = "pay_test_456";
    const signature = crypto.createHmac("sha256", secret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

    assert.equal(isValidRazorpaySignature(orderId, paymentId, signature, secret), true);
    assert.equal(isValidRazorpaySignature(orderId, "pay_other", signature, secret), false);
    assert.equal(isValidRazorpaySignature(orderId, paymentId, "bad-signature", secret), false);
});

test("settlement pipeline calculates paid, pending, and status atomically", () => {
    const payment = {
        _id: "507f1f77bcf86cd799439011",
        amount: 125.5
    };
    const pipeline = buildPaymentSettlementPipeline(
        payment,
        "pay_test_456",
        "signature-test",
        new Date("2026-12-17T16:00:00.000Z")
    );

    assert.equal(pipeline.length, 2);
    assert.ok(JSON.stringify(pipeline).includes('"status":"Paid"'));
    assert.ok(JSON.stringify(pipeline).includes('"razorpayPaymentId":"pay_test_456"'));
    assert.ok(JSON.stringify(pipeline).includes('"$round"'));
});
