const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Faculty = require("../models/Faculty");
const Student = require("../models/Student");
const { createNotification } = require("../services/notificationService");
const { FACULTY_ROLES, getPortalForRole } = require("../utils/roles");
const { syncStudentToAllocations } = require("../services/studentEnrollmentService");
const { generateUniqueRollNumber } = require("../services/studentIdentityService");

const jwtSecret = process.env.JWT_SECRET;

const normalizePublicRole = (role) => {
    const normalized = String(role || "").trim().toLowerCase();

    if (normalized === "teacher" || normalized === "faculty/teacher" || normalized === "faculty_teacher") {
        return "faculty";
    }

    if (normalized === "admin" || normalized === "student" || normalized === "faculty") {
        return normalized;
    }

    return null;
};

const buildAuthResponse = (user) => ({
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    facultyId: user.facultyId,
    studentId: user.studentId,
    rollNumber: user.rollNumber,
    mustChangePassword: Boolean(user.mustChangePassword)
});

const registerPublicUser = async (payload) => {
    const role = normalizePublicRole(payload.role);

    if (!role) {
        throw new Error("Invalid registration role requested");
    }

    if (["hod", "principal", "super_admin", "accountant", "librarian", "transport_manager", "warden"].includes(String(payload.role || "").trim().toLowerCase())) {
        throw new Error("Higher-privilege roles cannot be self-registered from the public form");
    }

    const sanitizedEmail = String(payload.email || "").trim().toLowerCase();
    const password = String(payload.password || "");
    const rollNumber = role === "student"
        ? String(payload.rollNumber || "").trim() || await generateUniqueRollNumber()
        : "";

    if (!payload.name || !sanitizedEmail || !password) {
        throw new Error("Name, email, and password are required");
    }

    if (password.length < 8) {
        throw new Error("Password must be at least 8 characters long");
    }

    if (role === "admin") {
        const adminSecret = process.env.ADMIN_SECRET;
        if (!adminSecret || String(payload.adminCode || "") !== adminSecret) {
            throw new Error("Invalid admin registration code");
        }
    }

    const existingUser = await User.findOne({
        $or: [
            { email: sanitizedEmail },
            ...(role === "student" ? [{ rollNumber }] : [])
        ].filter((condition) => condition && Object.values(condition)[0])
    });

    if (existingUser) {
        throw new Error(role === "student" ? "A student with this email or roll number already exists" : "An account with this email already exists");
    }

    if (role === "student") {
        const existingStudent = await Student.findOne({
            $or: [
                { rollNumber },
                { email: sanitizedEmail }
            ].filter((condition) => Object.values(condition)[0])
        });

        if (existingStudent) {
            throw new Error("Student roll number or email is already registered");
        }

        if (!rollNumber) {
            throw new Error("Roll number is required for student registration");
        }

        // Enforce required student fields
        const requiredStudentFields = ["phone", "department", "course", "year", "semester", "section"];
        const missingFields = requiredStudentFields.filter((f) => !payload[f] && payload[f] !== 0);
        if (missingFields.length) {
            throw new Error(`Missing required student fields: ${missingFields.join(", ")}`);
        }

        const course = String(payload.course || "").trim() || "General";
        const department = String(payload.department || "").trim() || course;

        const student = await Student.create({
            studentId: Student.generateStudentId(),
            name: payload.name,
            email: sanitizedEmail,
            phone: payload.phone || "",
            rollNumber,
            course,
            department,
            year: Number(payload.year || 1),
            semester: Number(payload.semester || 1),
            section: String(payload.section || "A").toUpperCase(),
            status: "active"
        });

        const user = await User.create({
            name: payload.name,
            email: sanitizedEmail,
            rollNumber,
            password: await bcrypt.hash(password, 10),
            role: "student",
            studentId: student._id,
            status: "active",
            mustChangePassword: true
        });

        student.userId = user._id;
        await student.save();
        await syncStudentToAllocations(student);

        return {
            user,
            token: jwt.sign(
                {
                    id: user._id,
                    role: user.role,
                    studentId: user.studentId,
                    rollNumber: user.rollNumber,
                    facultyId: user.facultyId,
                    portal: getPortalForRole(user.role)?.key || null
                },
                jwtSecret,
                { expiresIn: "7d" }
            )
        };
    }

    if (role === "faculty") {
        const facultyId = String(payload.facultyId || "").trim();
        const existingFaculty = await Faculty.findOne({
            $or: [
                { email: sanitizedEmail },
                { employeeId: facultyId }
            ].filter((condition) => Object.values(condition)[0])
        });

        if (existingFaculty) {
            throw new Error("Faculty email or faculty ID is already registered");
        }

        if (!facultyId) {
            throw new Error("Faculty ID is required");
        }

        const user = await User.create({
            name: payload.name,
            email: sanitizedEmail,
            password: await bcrypt.hash(password, 10),
            role: "faculty",
            status: "active",
            mustChangePassword: true
        });

        const faculty = await Faculty.create({
            userId: user._id,
            fullName: payload.name,
            email: sanitizedEmail,
            phone: payload.phone || "",
            gender: payload.gender || "Other",
            dateOfBirth: payload.dateOfBirth || new Date("2000-01-01"),
            employeeId: facultyId,
            department: String(payload.department || "").trim() || "General",
            designation: String(payload.designation || "").trim() || "Faculty",
            subject: String(payload.subject || payload.department || "General").trim(),
            qualification: String(payload.qualification || "Bachelor's Degree").trim(),
            experience: Number(payload.experience || 0),
            joiningDate: payload.joiningDate || new Date(),
            facultyRole: "faculty",
            status: "active"
        });

        user.facultyId = faculty._id;
        await user.save();

        return {
            user,
            token: jwt.sign(
                {
                    id: user._id,
                    role: user.role,
                    facultyId: user.facultyId,
                    studentId: user.studentId,
                    rollNumber: user.rollNumber,
                    portal: getPortalForRole(user.role)?.key || null
                },
                jwtSecret,
                { expiresIn: "7d" }
            )
        };
    }

    const user = await User.create({
        name: payload.name,
        email: sanitizedEmail,
        password: await bcrypt.hash(password, 10),
        role: "admin",
        status: "active"
    });

    return {
        user,
        token: jwt.sign(
            {
                id: user._id,
                role: user.role,
                facultyId: user.facultyId,
                studentId: user.studentId,
                rollNumber: user.rollNumber,
                portal: getPortalForRole(user.role)?.key || null
            },
            jwtSecret,
            { expiresIn: "7d" }
        )
    };
};

// REGISTER
const registerUser = async (req, res) => {

    // Log incoming registration requests for debugging
    console.log('registerUser called', { path: req.path, body: req.body && { ...(req.body.name && { name: req.body.name }), email: req.body.email } });

    try {

        const { name, email, password, role, adminCode, rollNumber, phone, department, course, year, semester, section, facultyId, designation } = req.body;

        const result = await registerPublicUser({
            name,
            email,
            password,
            role,
            adminCode,
            rollNumber,
            phone,
            department,
            course,
            year,
            semester,
            section,
            facultyId,
            designation
        });

        res.status(201).json({
            user: buildAuthResponse(result.user),
            token: result.token,
            portal: getPortalForRole(result.user.role),
            redirectPath: getPortalForRole(result.user.role)?.redirectPath || "/home"
        });

    } catch (error) {
        console.error("Registration error:", error.message);
        res.status(400).json({ message: error.message || "Registration failed" });
    }
};

// LOGIN
const loginUser = async (req, res) => {

    try {

        const { email, password } = req.body;

        const user = await User.findOne({ email: email.toLowerCase() });

        if (!user) {
            return res.status(400).json({ message: "User not found" });
        }

        let isMatch = false;

        // Detect bcrypt hash (starts with $2a$, $2b$, or $2y$)
        const looksLikeHash = typeof user.password === 'string' && /^\$2[aby]\$\d{2}\$/.test(user.password);

        if (looksLikeHash) {
            isMatch = await bcrypt.compare(password, user.password);
        } else {
            // Legacy plaintext password in DB — compare directly and upgrade to hashed password
            if (password === user.password) {
                isMatch = true;
                const newHash = await bcrypt.hash(password, 10);
                try {
                    user.password = newHash;
                    await user.save();
                    console.log("Upgraded legacy plaintext password to bcrypt for user:", user.email);
                } catch (e) {
                    console.log("Failed to upgrade password hash:", e.message);
                }
            }
        }

        if (!isMatch) {
            return res.status(400).json({ message: "Invalid password" });
        }

        if (user.status !== "active") {
            return res.status(403).json({ message: "Account is not active. Contact the administrator." });
        }

        user.isOnline = true;
        user.lastLoginAt = new Date();
        await user.save();

        let faculty = null;
        if (user.facultyId) {
            faculty = await Faculty.findByIdAndUpdate(
                user.facultyId,
                { isOnline: true, lastLoginAt: new Date() },
                { returnDocument: "after" }
            );
        }

        if (FACULTY_ROLES.includes(user.role)) {
            await createNotification({
                facultyId: faculty?._id,
                facultyName: faculty?.fullName || user.name,
                title: "Faculty login",
                activityType: "Faculty Login",
                message: `${faculty?.fullName || user.name} logged in.`,
                actorRole: user.role,
                category: "auth",
                recipientRole: "admin"
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role,
                facultyId: user.facultyId,
                portal: getPortalForRole(user.role)?.key || null
            },
            jwtSecret,
            { expiresIn: "1d" }
        );

        const portal = getPortalForRole(user.role);

        res.json({
            user: {
                _id: user._id,
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                facultyId: user.facultyId
            },
            token,
            portal,
            redirectPath: portal?.redirectPath || "/home"
        });

    } catch (error) {
        console.error("Login error:", error.message);
        res.status(500).json({ message: "Server error: " + error.message });
    }
};

const promoteUser = async (req, res) => {
    try {
        const { id, email } = req.body;

        if (!id && !email) {
            return res.status(400).json({ message: "Please provide a user ID or email to promote." });
        }

        const filter = id ? { _id: id } : { email };

        const user = await User.findOneAndUpdate(
            filter,
            { role: "admin" },
            { returnDocument: "after" }
        );

        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        res.json({
            message: "User promoted to admin successfully.",
            user
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { registerUser, loginUser, promoteUser };
