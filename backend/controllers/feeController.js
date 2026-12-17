const crypto = require("crypto");
const https = require("https");
const mongoose = require("mongoose");
const Fee = require("../models/Fee");
const FeeStructure = require("../models/FeeStructure");
const Student = require("../models/Student");
const { resolveStudentForUser } = require("../services/studentAccessService");
const { parseFeeAmount, parseFeeDueDate } = require("../utils/feeHelpers");
const { buildPaymentSettlementPipeline, isValidRazorpaySignature } = require("../utils/feePaymentHelpers");
const { ADMIN_ROLES, FEE_MANAGER_ROLES } = require("../utils/roles");

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

const studentSelect = "name email rollNumber course year phone photo";

const userCanAccessStudent = async (req, studentId, allowAccountant = false) => {
    if (ADMIN_ROLES.includes(req.user?.role) || (allowAccountant && req.user?.role === "accountant")) {
        return true;
    }

    if (String(req.user?.studentId || "") === String(studentId)) {
        return true;
    }

    const student = await Student.findById(studentId).select("userId");

    if (!student) {
        return false;
    }

    return String(student.userId || "") === String(req.user?.id || "");
};

const makeReceiptNo = (studentId) => {
    const suffix = Date.now().toString(36).toUpperCase();
    const random = crypto.randomBytes(4).toString("hex").toUpperCase();
    return `FEE-${String(studentId).slice(-6).toUpperCase()}-${suffix}-${random}`;
};

const createRazorpayOrder = (payload) => {
    const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64");
    const body = JSON.stringify(payload);

    const options = {
        hostname: "api.razorpay.com",
        path: "/v1/orders",
        method: "POST",
        headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(body)
        }
    };

    return new Promise((resolve, reject) => {
        const request = https.request(options, (response) => {
            let data = "";

            response.on("data", (chunk) => {
                data += chunk;
            });

            response.on("end", () => {
                try {
                    const parsed = data ? JSON.parse(data) : {};

                    if (response.statusCode >= 200 && response.statusCode < 300) {
                        resolve(parsed);
                    } else {
                        reject(new Error(parsed.error?.description || "Unable to create Razorpay order"));
                    }
                } catch (error) {
                    reject(error);
                }
            });
        });

        request.on("error", reject);
        request.write(body);
        request.end();
    });
};

exports.getAllFees = async (req, res) => {
    try {
        const fees = await Fee.find()
            .populate("studentId", studentSelect)
            .populate("feeStructure", "name department semester academicYear")
            .sort({ updatedAt: -1 });

        res.json(fees);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getFeeStructures = async (_req, res) => {
    try {
        const structures = await FeeStructure.find({ status: "active" })
            .sort({ department: 1, semester: 1, academicYear: -1, name: 1 });
        res.json(structures);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createFeeStructure = async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        const department = String(req.body.department || "").trim();
        const academicYear = String(req.body.academicYear || "").trim();
        const semester = Number(req.body.semester);
        const amount = parseFeeAmount(req.body.amount);
        const dueDate = parseFeeDueDate(req.body.dueDate);

        if (!name || name.length > 120 || !department || !academicYear ||
            !Number.isInteger(semester) || semester < 1 || semester > 8 ||
            amount === null || amount <= 0 || !dueDate) {
            return res.status(400).json({
                message: "Name, department, semester (1-8), academic year, positive amount, and valid due date are required"
            });
        }

        const structure = await FeeStructure.create({
            name,
            department,
            semester,
            academicYear,
            amount,
            dueDate,
            createdBy: req.user.id
        });
        return res.status(201).json(structure);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "A fee structure with this name already exists for that class and academic year" });
        }
        return res.status(500).json({ message: error.message });
    }
};

exports.assignFee = async (req, res) => {
    try {
        const { studentId, feeStructureId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(studentId)) {
            return res.status(400).json({ message: "A valid student is required" });
        }

        const student = await Student.findOne({ _id: studentId, status: "active" });

        if (!student) {
            return res.status(404).json({ message: "Active student not found" });
        }

        let structure;
        if (feeStructureId) {
            if (!mongoose.Types.ObjectId.isValid(feeStructureId)) {
                return res.status(400).json({ message: "Invalid fee structure" });
            }
            structure = await FeeStructure.findOne({ _id: feeStructureId, status: "active" });
            if (!structure) return res.status(404).json({ message: "Active fee structure not found" });
            const studentDepartment = String(student.department || student.course || "").trim().toLowerCase();
            if (studentDepartment !== structure.department.trim().toLowerCase() ||
                Number(student.semester || student.year) !== structure.semester) {
                return res.status(403).json({ message: "This fee structure does not match the student's department and semester" });
            }
        }

        const amount = structure ? structure.amount : parseFeeAmount(req.body.totalFees);
        const dueDate = structure ? structure.dueDate : parseFeeDueDate(req.body.dueDate);
        if (amount === null || amount < 0 || !dueDate) {
            return res.status(400).json({ message: "A valid total fee and due date are required" });
        }

        let fee = await Fee.findOne({ studentId });

        if (!fee) {
            fee = new Fee({
                studentId,
                totalFees: amount,
                dueDate,
                feeStructure: structure?._id,
                assignedBy: req.user.id
            });
        } else {
            const paidFees = Number(fee.paidFees || 0);
            const outstandingOrders = fee.paymentHistory
                .filter((payment) => payment.status === "Created")
                .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
            if (amount < paidFees) {
                return res.status(409).json({ message: "Total fees cannot be reduced below the amount already paid" });
            }
            if (amount - paidFees < outstandingOrders) {
                return res.status(409).json({ message: "Total fees cannot be reduced below active payment orders" });
            }
            fee.totalFees = amount;
            fee.dueDate = dueDate;
            fee.feeStructure = structure?._id;
            fee.assignedBy = req.user.id;
        }

        fee.recalculate();
        await fee.save();
        await fee.populate([
            { path: "studentId", select: studentSelect },
            { path: "feeStructure", select: "name department semester academicYear" }
        ]);

        res.status(201).json(fee);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "A fee record already exists for this student" });
        }
        if (error.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: error.message });
    }
};

exports.getMyFeeDashboard = async (req, res) => {
    try {
        if (req.user?.role !== "student") {
            return res.status(403).json({ message: "Student fee dashboard access required" });
        }
        const student = await resolveStudentForUser(req.user);
        if (!student || student.status !== "active") {
            return res.status(404).json({ message: "Active student profile not found" });
        }
        const [fee, populatedStudent] = await Promise.all([
            Fee.findOne({ studentId: student._id })
                .populate("feeStructure", "name department semester academicYear"),
            Student.findById(student._id).select(studentSelect)
        ]);
        const history = fee?.paymentHistory || [];
        history.sort((a, b) => new Date(b.createdAt || b.paidAt) - new Date(a.createdAt || a.paidAt));
        res.json({
            student: populatedStudent,
            fee,
            history
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getStudentFee = async (req, res) => {
    try {
        const { id } = req.params;
        const allowed = await userCanAccessStudent(req, id, true);

        if (!allowed) {
            return res.status(403).json({ message: "You can only view your own fee record" });
        }

        const fee = await Fee.findOne({ studentId: id }).populate("studentId", studentSelect);

        if (!fee) {
            return res.json(null);
        }

        res.json(fee);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getFeeHistory = async (req, res) => {
    try {
        const { id } = req.params;
        const allowed = await userCanAccessStudent(req, id, true);

        if (!allowed) {
            return res.status(403).json({ message: "You can only view your own payment history" });
        }

        const fee = await Fee.findOne({ studentId: id }).select("paymentHistory");
        const history = fee?.paymentHistory || [];

        res.json(
            history.sort((a, b) => new Date(b.createdAt || b.paidAt) - new Date(a.createdAt || a.paidAt))
        );
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createPaymentOrder = async (req, res) => {
    try {
        const { studentId, amount } = req.body;

        if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
            return res.status(503).json({
                message: "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in the backend environment."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(studentId) || amount === undefined) {
            return res.status(400).json({ message: "Student and payment amount are required" });
        }

        const allowed = await userCanAccessStudent(req, studentId);

        if (!allowed) {
            return res.status(403).json({ message: "You can only pay fees for your own student record" });
        }

        const fee = await Fee.findOne({ studentId }).populate("studentId", studentSelect);

        if (!fee) {
            return res.status(404).json({ message: "Fee record is not assigned yet" });
        }

        const paymentAmount = parseFeeAmount(amount);

        if (paymentAmount === null || paymentAmount <= 0) {
            return res.status(400).json({ message: "Payment amount must be greater than zero" });
        }

        fee.recalculate();
        if (paymentAmount > fee.pendingAmount) {
            return res.status(400).json({ message: "Payment amount cannot exceed pending fees" });
        }

        const existingOrder = fee.paymentHistory.find((payment) => payment.status === "Created");
        if (existingOrder) {
            if (!existingOrder.razorpayOrderId) {
                return res.status(409).json({ message: "A payment order is already being created. Retry shortly." });
            }
            return res.json({
                keyId: RAZORPAY_KEY_ID,
                order: {
                    id: existingOrder.razorpayOrderId,
                    amount: Math.round(existingOrder.amount * 100),
                    currency: "INR"
                },
                receiptNo: existingOrder.receiptNo,
                student: fee.studentId,
                reusedOrder: true
            });
        }

        const receiptNo = makeReceiptNo(studentId);
        const reservation = await Fee.findOneAndUpdate(
            {
                _id: fee._id,
                studentId,
                "paymentHistory.status": { $ne: "Created" },
                $expr: {
                    $gte: [
                        { $round: [{ $subtract: ["$totalFees", { $ifNull: ["$paidFees", 0] }] }, 2] },
                        paymentAmount
                    ]
                }
            },
            {
                $push: {
                    paymentHistory: {
                        amount: paymentAmount,
                        method: "Razorpay",
                        status: "Created",
                        receiptNo
                    }
                }
            },
            { returnDocument: "after" }
        );
        if (!reservation) {
            const latestFee = await Fee.findById(fee._id).populate("studentId", studentSelect);
            const pendingOrder = latestFee?.paymentHistory.find((payment) => payment.status === "Created");
            if (pendingOrder?.razorpayOrderId) {
                return res.json({
                    keyId: RAZORPAY_KEY_ID,
                    order: {
                        id: pendingOrder.razorpayOrderId,
                        amount: Math.round(pendingOrder.amount * 100),
                        currency: "INR"
                    },
                    receiptNo: pendingOrder.receiptNo,
                    student: latestFee.studentId,
                    reusedOrder: true
                });
            }
            return res.status(409).json({ message: "The available balance changed. Refresh fees and try again." });
        }

        const reservedPayment = reservation.paymentHistory.find((payment) => payment.receiptNo === receiptNo);
        let order;
        try {
            order = await createRazorpayOrder({
                amount: Math.round(paymentAmount * 100),
                currency: "INR",
                receipt: receiptNo,
                notes: {
                    studentId: String(studentId),
                    feeId: String(fee._id)
                }
            });
            if (!order?.id) {
                throw new Error("Payment provider did not return an order ID");
            }
        } catch (error) {
            await Fee.updateOne(
                {
                    _id: fee._id,
                    paymentHistory: { $elemMatch: { _id: reservedPayment._id, status: "Created" } }
                },
                { $set: { "paymentHistory.$.status": "Failed" } }
            );
            return res.status(502).json({ message: error.message || "Unable to create payment order" });
        }

        const orderedFee = await Fee.findOneAndUpdate(
            {
                _id: fee._id,
                paymentHistory: { $elemMatch: { _id: reservedPayment._id, status: "Created" } }
            },
            { $set: { "paymentHistory.$.razorpayOrderId": order.id } },
            { returnDocument: "after" }
        ).populate("studentId", studentSelect);
        if (!orderedFee) {
            return res.status(500).json({ message: "Payment order was created but could not be linked to the fee record" });
        }

        return res.status(201).json({
            keyId: RAZORPAY_KEY_ID,
            order,
            receiptNo,
            student: orderedFee.studentId,
            reusedOrder: false
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({ message: error.message });
    }
};

const createPaymentResponse = (fee, payment) => ({
    message: "Payment verified successfully",
    fee,
    receipt: {
        receiptNo: payment.receiptNo,
        studentName: fee.studentId?.name,
        rollNumber: fee.studentId?.rollNumber,
        amount: payment.amount,
        paidAt: payment.paidAt,
        paymentId: payment.razorpayPaymentId,
        orderId: payment.razorpayOrderId,
        status: payment.status
    }
});

exports.verifyPayment = async (req, res) => {
    try {
        const {
            studentId,
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        if (!RAZORPAY_KEY_SECRET) {
            return res.status(503).json({ message: "Razorpay secret is not configured" });
        }

        if (!mongoose.Types.ObjectId.isValid(studentId) || !razorpay_order_id ||
            !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ message: "Payment verification details are required" });
        }

        const allowed = await userCanAccessStudent(req, studentId);

        if (!allowed) {
            return res.status(403).json({ message: "You can only verify your own fee payment" });
        }

        if (!isValidRazorpaySignature(
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            RAZORPAY_KEY_SECRET
        )) {
            return res.status(400).json({ message: "Invalid payment signature" });
        }

        const fee = await Fee.findOne({
            studentId,
            "paymentHistory.razorpayOrderId": razorpay_order_id
        }).populate("studentId", studentSelect);

        if (!fee) {
            return res.status(404).json({ message: "Fee payment order was not found" });
        }

        const payment = fee.paymentHistory.find(
            (item) => item.razorpayOrderId === razorpay_order_id
        );
        if (!payment) {
            return res.status(404).json({ message: "Payment order not found" });
        }

        if (payment.status === "Paid") {
            if (payment.razorpayPaymentId !== razorpay_payment_id) {
                return res.status(409).json({ message: "This payment order was already settled with a different payment ID" });
            }
            return res.json(createPaymentResponse(fee, payment));
        }
        if (payment.status !== "Created") {
            return res.status(409).json({ message: "This payment order is no longer available for settlement" });
        }

        const paidAt = new Date();
        const settledFee = await Fee.findOneAndUpdate(
            {
                _id: fee._id,
                studentId,
                paymentHistory: {
                    $elemMatch: {
                        _id: payment._id,
                        razorpayOrderId: razorpay_order_id,
                        status: "Created"
                    }
                },
                $expr: {
                    $lte: [
                        { $round: [{ $add: [{ $ifNull: ["$paidFees", 0] }, Number(payment.amount)] }, 2] },
                        { $round: ["$totalFees", 2] }
                    ]
                }
            },
            buildPaymentSettlementPipeline(payment, razorpay_payment_id, razorpay_signature, paidAt),
            { returnDocument: "after" }
        ).populate("studentId", studentSelect);

        if (!settledFee) {
            const latestFee = await Fee.findOne({
                studentId,
                "paymentHistory.razorpayOrderId": razorpay_order_id
            }).populate("studentId", studentSelect);
            const latestPayment = latestFee?.paymentHistory.find(
                (item) => item.razorpayOrderId === razorpay_order_id
            );
            if (latestPayment?.status === "Paid" && latestPayment.razorpayPaymentId === razorpay_payment_id) {
                return res.json(createPaymentResponse(latestFee, latestPayment));
            }
            return res.status(409).json({
                message: "Payment could not be settled because the balance changed or this order was already processed"
            });
        }

        const settledPayment = settledFee.paymentHistory.find(
            (item) => item.razorpayOrderId === razorpay_order_id
        );
        return res.json(createPaymentResponse(settledFee, settledPayment));
    } catch (error) {
        res.status(error.statusCode || 500).json({ message: error.message });
    }
};
