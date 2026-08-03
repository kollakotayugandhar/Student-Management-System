require("dotenv").config();
const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const { Server } = require("socket.io");
const { initSocket } = require("./services/socketService");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || "*",
        methods: ["GET", "POST"],
        credentials: true
    }
});

initSocket(io);

io.on("connection", (socket) => {
    const role = socket.handshake.query.role || "admin";
    const studentId = socket.handshake.query.studentId;
    const facultyId = socket.handshake.query.facultyId;

    if (role) {
        socket.join(`role:${role}`);
    }

    if (studentId) {
        socket.join(`student:${studentId}`);
    }

    if (facultyId) {
        socket.join(`faculty:${facultyId}`);
    }

    if (role === "admin" || role === "super_admin") {
        socket.join("admins");
    }

    socket.on("disconnect", () => {
        socket.leaveAll();
    });
});

// Configure CORS for production
app.use(cors({
    origin: process.env.FRONTEND_URL || "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json({ limit: "2mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ==================== ROUTES ====================

// Auth routes
app.use("/api/auth", require("./routes/authRoutes"));

// College branding/settings routes
app.use("/api/college-settings", require("./routes/collegeSettingsRoutes"));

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

// Notifications routes
app.use("/api/notifications", require("./routes/notificationRoutes"));

// Academic management routes
app.use("/api/academic", require("./routes/academicManagementRoutes"));

// Admission routes
app.use("/api/admission", require("./routes/admissionRoutes"));

// ERP module routes
app.use("/api/erp", require("./routes/erpModulesRoutes"));

// Enterprise modules routes
app.use("/api/enterprise", require("./routes/enterpriseModulesRoutes"));

// Student portal routes
app.use("/api/student-portal", require("./routes/studentPortalRoutes"));

// Faculty portal routes
app.use("/api/faculty-portal", require("./routes/facultyPortalRoutes"));

// Principal analytics routes
app.use("/api/principal", require("./routes/principalAnalyticsRoutes"));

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
server.listen(PORT, () => {
    console.log(`🚀 Server Running on Port ${PORT}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || "development"}`);
});

