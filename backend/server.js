require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// Configure CORS for production
app.use(cors({
    origin: process.env.FRONTEND_URL || "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// ==================== ROUTES ====================

// Auth routes
app.use("/api/auth", require("./routes/authRoutes"));

// Student routes
app.use("/api/students", require("./routes/studentRoutes"));

// Attendance routes
app.use("/api/attendance", require("./routes/attendanceRoutes"));

// Results routes
app.use("/api/results", require("./routes/resultRoutes"));

// Users routes
app.use("/api/users", require("./routes/userRoutes"));

// Fees routes
app.use("/api/fees", require("./routes/feeRoutes"));

// AI routes
app.use("/api/ai", require("./routes/aiRoutes"));

// ==================== FACULTY ROUTES ====================
// Faculty management routes
app.use("/api/faculty", require("./routes/facultyRoutes"));
app.use("/api/subjects", require("./routes/subjectRoutes"));
app.use("/api/faculty-attendance", require("./routes/facultyAttendanceRoutes"));
app.use("/api/leave", require("./routes/leaveRoutes"));
app.use("/api/salary", require("./routes/salaryRoutes"));
app.use("/api/timetable", require("./routes/timetableRoutes"));
app.use("/api/hod", require("./routes/hodRoutes"));
app.use("/api/performance", require("./routes/performanceRoutes"));

// ==================== DATABASE CONNECTION ====================
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ MongoDB Connected"))
    .catch((err) => console.log("❌ MongoDB Connection Error:", err));

// ==================== HEALTH CHECK ====================
app.get("/", (req, res) => {
    res.json({
        message: "✅ College ERP API Running",
        version: "1.0.0",
        status: "active"
    });
});

// ==================== ERROR HANDLING ====================
app.use((err, req, res, next) => {
    console.error("❌ Error:", err.message);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal Server Error"
    });
});

// ==================== SERVER STARTUP ====================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server Running on Port ${PORT}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || "development"}`);
});

