require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });
const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const { Server } = require("socket.io");
const { initSocket } = require("./services/socketService");
const createSocketAuthMiddleware = require("./middleware/socketAuthMiddleware");
const { ADMIN_ROLES } = require("./utils/roles");

const allowedOrigins = new Set(
    String(process.env.FRONTEND_URL || "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
);
if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:5173");
    allowedOrigins.add("http://127.0.0.1:5173");
}
const corsOrigin = (origin, callback) => callback(null, !origin || allowedOrigins.has(origin));

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: corsOrigin,
        methods: ["GET", "POST"],
        credentials: true
    }
});

initSocket(io);

io.use(createSocketAuthMiddleware());

io.on("connection", (socket) => {
    const { role, studentId, facultyId } = socket.data.user;

    if (role) {
        socket.join(`role:${role}`);
    }
    socket.join("role:all");

    if (studentId) {
        socket.join(`student:${studentId}`);
    }

    if (facultyId) {
        socket.join(`faculty:${facultyId}`);
    }

    if (ADMIN_ROLES.includes(role)) {
        socket.join("admins");
    }

    socket.on("disconnect", () => {
        socket.leaveAll();
    });
});

// Configure CORS for production
app.use(cors({
    origin: corsOrigin,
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
app.use("/api/examinations", require("./routes/examinationRoutes"));
app.use("/api/assignments", require("./routes/assignmentRoutes"));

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

// ==================== HEALTH CHECK ====================
app.get("/", (req, res) => {
    res.json({
        message: "✅ College ERP API Running",
        version: "1.0.0",
        status: mongoose.connection.readyState === 1 ? "ready" : "database-disconnected"
    });
});

app.get("/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
        status: connected ? "ok" : "degraded",
        backend: { status: "running", port: req.socket.localPort },
        database: { connected, state: mongoose.connection.readyState }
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

const startServer = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is required to start the College ERP API");
    }
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || ["your_secret_key", "secretkey", "replace_with_a_strong_secret"].includes(process.env.JWT_SECRET)) {
        throw new Error("JWT_SECRET must be configured with a strong value of at least 32 characters");
    }
    if (process.env.NODE_ENV === "production" && !process.env.FRONTEND_URL) {
        throw new Error("FRONTEND_URL must be configured in production");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB Connected");

    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(PORT, () => {
            server.removeListener("error", reject);
            console.log(`🚀 Server Running on Port ${PORT}`);
            console.log(`📍 Environment: ${process.env.NODE_ENV || "development"}`);
            resolve();
        });
    });
};

if (require.main === module) {
    startServer().catch((error) => {
        console.error(`❌ Server startup failed: ${error.message}`);
        process.exitCode = 1;
    });
}

module.exports = { app, server, startServer };

