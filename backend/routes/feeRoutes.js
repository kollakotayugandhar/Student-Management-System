const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const {
    assignFee,
    createPaymentOrder,
    getAllFees,
    getFeeHistory,
    getStudentFee,
    verifyPayment
} = require("../controllers/feeController");

router.get("/", protect, adminOnly, getAllFees);
router.post("/assign", protect, adminOnly, assignFee);
router.post("/pay", protect, createPaymentOrder);
router.post("/verify", protect, verifyPayment);
router.get("/student/:id", protect, getStudentFee);
router.get("/history/:id", protect, getFeeHistory);

module.exports = router;
