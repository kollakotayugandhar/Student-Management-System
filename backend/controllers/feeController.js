const crypto = require("crypto");
const https = require("https");
const Fee = require("../models/Fee");
const Student = require("../models/Student");
const { isAdminRole } = require("../utils/roles");

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

const studentSelect = "name email rollNumber course year phone photo";

const sameText = (a, b) =>
    Boolean(a && b && String(a).trim().toLowerCase() === String(b).trim().toLowerCase());

const userCanAccessStudent = async (req, studentId) => {
    if (isAdminRole(req.user?.role)) {
        return true;
    }

    const student = await Student.findById(studentId).select("name email rollNumber");

    if (!student) {
        return false;
    }

    return sameText(student.email, req.user?.email) || sameText(student.name, req.user?.name);
};

const makeReceiptNo = (studentId) => {
    const suffix = Date.now().toString(36).toUpperCase();
    return `FEE-${String(studentId).slice(-6).toUpperCase()}-${suffix}`;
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
            .sort({ updatedAt: -1 });

        res.json(fees);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.assignFee = async (req, res) => {
    try {
        const { studentId, totalFees, dueDate } = req.body;

        if (!studentId || totalFees === undefined || !dueDate) {
            return res.status(400).json({ message: "Student, total fees, and due date are required" });
        }

        const student = await Student.findById(studentId);

        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        const amount = Number(totalFees);

        if (Number.isNaN(amount) || amount < 0) {
            return res.status(400).json({ message: "Total fees must be a valid amount" });
        }

        let fee = await Fee.findOne({ studentId });

        if (!fee) {
            fee = new Fee({
                studentId,
                totalFees: amount,
                dueDate,
                assignedBy: req.user.id
            });
        } else {
            fee.totalFees = amount;
            fee.dueDate = dueDate;
            fee.assignedBy = req.user.id;
        }

        fee.recalculate();
        await fee.save();
        await fee.populate("studentId", studentSelect);

        res.status(201).json(fee);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getStudentFee = async (req, res) => {
    try {
        const { id } = req.params;
        const allowed = await userCanAccessStudent(req, id);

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
        const allowed = await userCanAccessStudent(req, id);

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

        if (!studentId || amount === undefined) {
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

        const paymentAmount = Number(amount);

        if (Number.isNaN(paymentAmount) || paymentAmount <= 0) {
            return res.status(400).json({ message: "Payment amount must be greater than zero" });
        }

        if (paymentAmount > fee.pendingAmount) {
            return res.status(400).json({ message: "Payment amount cannot exceed pending fees" });
        }

        const receiptNo = makeReceiptNo(studentId);
        const order = await createRazorpayOrder({
            amount: Math.round(paymentAmount * 100),
            currency: "INR",
            receipt: receiptNo,
            notes: {
                studentId: String(studentId),
                feeId: String(fee._id)
            }
        });

        fee.paymentHistory.push({
            amount: paymentAmount,
            method: "Razorpay",
            status: "Created",
            receiptNo,
            razorpayOrderId: order.id
        });

        await fee.save();

        res.status(201).json({
            keyId: RAZORPAY_KEY_ID,
            order,
            receiptNo,
            student: fee.studentId
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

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

        if (!studentId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ message: "Payment verification details are required" });
        }

        const allowed = await userCanAccessStudent(req, studentId);

        if (!allowed) {
            return res.status(403).json({ message: "You can only verify your own fee payment" });
        }

        const generatedSignature = crypto
            .createHmac("sha256", RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        const fee = await Fee.findOne({ studentId }).populate("studentId", studentSelect);

        if (!fee) {
            return res.status(404).json({ message: "Fee record not found" });
        }

        const payment = fee.paymentHistory.find(
            (item) => item.razorpayOrderId === razorpay_order_id
        );

        if (!payment) {
            return res.status(404).json({ message: "Payment order not found" });
        }

        if (generatedSignature !== razorpay_signature) {
            payment.status = "Failed";
            await fee.save();
            return res.status(400).json({ message: "Invalid payment signature" });
        }

        if (payment.status !== "Paid") {
            payment.status = "Paid";
            payment.razorpayPaymentId = razorpay_payment_id;
            payment.razorpaySignature = razorpay_signature;
            payment.paidAt = new Date();
            fee.paidAmount += payment.amount;
            fee.recalculate();
            await fee.save();
        }

        res.json({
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
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
