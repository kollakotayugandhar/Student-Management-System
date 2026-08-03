const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { FEE_MANAGER_ROLES } = require("../utils/roles");
const {
    assignFee,
    createPaymentOrder,
    getAllFees,
    getFeeHistory,
    getStudentFee,
    verifyPayment
} = require("../controllers/feeController");

router.get("/", protect, roleMiddleware(...FEE_MANAGER_ROLES), getAllFees);
router.post("/assign", protect, roleMiddleware(...FEE_MANAGER_ROLES), assignFee);
router.post("/pay", protect, createPaymentOrder);
router.post("/verify", protect, verifyPayment);
router.get("/student/:id", protect, getStudentFee);
router.get("/history/:id", protect, getFeeHistory);

module.exports = router;
