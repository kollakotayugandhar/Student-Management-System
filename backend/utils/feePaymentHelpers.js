const crypto = require("crypto");

const isValidRazorpaySignature = (orderId, paymentId, signature, secret) => {
    if (!orderId || !paymentId || !secret || !/^[a-f\d]{64}$/i.test(String(signature || ""))) {
        return false;
    }

    const expected = crypto
        .createHmac("sha256", secret)
        .update(`${orderId}|${paymentId}`)
        .digest();
    const received = Buffer.from(signature, "hex");
    return expected.length === received.length && crypto.timingSafeEqual(expected, received);
};

const buildPaymentSettlementPipeline = (payment, paymentId, signature, paidAt) => {
    const nextPaidFees = {
        $round: [{ $add: [{ $ifNull: ["$paidFees", 0] }, Number(payment.amount)] }, 2]
    };
    const nextPendingFees = {
        $max: [0, { $round: [{ $subtract: ["$totalFees", nextPaidFees] }, 2] }]
    };

    return [
        {
            $set: {
                paymentHistory: {
                    $map: {
                        input: { $ifNull: ["$paymentHistory", []] },
                        as: "payment",
                        in: {
                            $cond: [
                                { $eq: ["$$payment._id", payment._id] },
                                {
                                    $mergeObjects: [
                                        "$$payment",
                                        {
                                            status: "Paid",
                                            razorpayPaymentId: paymentId,
                                            razorpaySignature: signature,
                                            paidAt
                                        }
                                    ]
                                },
                                "$$payment"
                            ]
                        }
                    }
                },
                paidFees: nextPaidFees,
                pendingFees: nextPendingFees
            }
        },
        {
            $set: {
                status: {
                    $switch: {
                        branches: [
                            { case: { $eq: ["$pendingFees", 0] }, then: "Paid" },
                            { case: { $gt: ["$paidFees", 0] }, then: "Partial" }
                        ],
                        default: "Pending"
                    }
                }
            }
        }
    ];
};

module.exports = {
    buildPaymentSettlementPipeline,
    isValidRazorpaySignature
};
