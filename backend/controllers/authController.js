const User = require("../models/User");
const Faculty = require("../models/Faculty");
const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createNotification } = require("../services/notificationService");
const { syncStudentToAllocations } = require("../services/studentEnrollmentService");
const { generateUniqueRollNumber } = require("../services/studentIdentityService");
const {
    FACULTY_ROLES,
    LOGIN_PORTALS,
    getLoginPortal,
    getPortalForRole
} = require("../utils/roles");

const jwtSecret = process.env.JWT_SECRET;
const MAIN_PORTAL_KEYS = new Set(["admin", "faculty", "student"]);

const safeUser = (user) => ({
    _id: user._id,
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    facultyId: user.facultyId,
    studentId: user.studentId || null,
    rollNumber: user.rollNumber || null,
    mustChangePassword: Boolean(user.mustChangePassword)
});

const comparePassword = async (user, password) => {
    let isMatch = false;
    const looksLikeHash = typeof user.password === "string" && /^\$2[aby]\$\d{2}\$/.test(user.password);

    if (looksLikeHash) {
        return bcrypt.compare(password, user.password);
    }

    if (password === user.password) {
        isMatch = true;
        user.password = await bcrypt.hash(password, 10);
        await user.save();
    }

    return isMatch;
};

const resolveRequestedPortal = (req) => {
    const portalInput = req.params.portal || req.body.portal || req.body.portalRole || req.body.role;

    if (!portalInput) {
        return { portal: null };
    }

    const portal = getLoginPortal(portalInput);

    if (!portal) {
        return {
            error: {
                status: 400,
                message: "Unknown login portal"
            }
        };
    }

    return { portal };
};

exports.getLoginPortals = (req, res) => {
    res.json({
        success: true,
        data: LOGIN_PORTALS
            .filter(({ key }) => MAIN_PORTAL_KEYS.has(key))
            .map(({ key, label, role, redirectPath }) => ({
            key,
            label,
            role,
            redirectPath
            }))
    });
};

// REGISTER
exports.register = async (req, res) => {
    try {
        const {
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
            section
        } = req.body;

        const normalizedRole = String(role || "").trim().toLowerCase();
        const publicRole = ["student", "faculty", "admin"].includes(normalizedRole) ? normalizedRole : "student";

        if (["hod", "principal", "super_admin"].includes(normalizedRole)) {
            return res.status(400).json({
                message: "Higher-privilege roles cannot be self-registered from the public form"
            });
        }

        if (publicRole === "admin") {
            const adminSecret = process.env.ADMIN_SECRET;
            if (!adminSecret || String(adminCode || "") !== adminSecret) {
                return res.status(401).json({ message: "Invalid admin registration code" });
            }
        }

        const sanitizedEmail = String(email || "").trim().toLowerCase();
        if (await User.findOne({ email: sanitizedEmail })) {
            return res.status(400).json({ message: "User already exists" });
        }

        if (publicRole === "student") {
            const normalizedRollNumber = String(rollNumber || "").trim() || await generateUniqueRollNumber();

            if (!phone || !department || !course || !year || !semester || !section) {
                return res.status(400).json({
                    message: "Student name, roll number, phone, department, course, year, semester, and section are required"
                });
            }

            const existingStudent = await Student.findOne({
                $or: [{ email: sanitizedEmail }, { rollNumber: normalizedRollNumber }]
            });

            if (existingStudent) {
                return res.status(400).json({ message: "Student roll number or email is already registered" });
            }

            const student = await Student.create({
                studentId: Student.generateStudentId(),
                name,
                email: sanitizedEmail,
                phone,
                rollNumber: normalizedRollNumber,
                department,
                course,
                year: Number(year),
                semester: Number(semester),
                section: String(section).trim().toUpperCase(),
                status: "active"
            });

            const hashedPassword = await bcrypt.hash(password, 10);
            const user = await User.create({
                name,
                email: sanitizedEmail,
                password: hashedPassword,
                role: publicRole,
                rollNumber: normalizedRollNumber,
                studentId: student._id,
                status: "active"
            });

            student.userId = user._id;
            await student.save();
            await syncStudentToAllocations(student);

            return res.status(201).json({
                user: safeUser(user)
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email: sanitizedEmail,
            password: hashedPassword,
            role: publicRole
        });

        res.status(201).json({
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// LOGIN
exports.login = async (req, res) => {
    try {

        const { email, password, rollNumber } = req.body;
        const identifier = (email || rollNumber || "").trim();

        if (!identifier || !password) {
            return res.status(400).json({
                message: "Email or Roll Number and password are required"
            });
        }

        const { portal: requestedPortal, error: portalError } = resolveRequestedPortal(req);

        if (portalError) {
            return res.status(portalError.status).json({
                message: portalError.message
            });
        }

        const normalizedIdentifier = identifier.toLowerCase();
        const user = await User.findOne({
            $or: [
                { email: normalizedIdentifier },
                { rollNumber: identifier }
            ]
        }).select("+password");

        if (!user) {
            return res.status(400).json({
                message: "Invalid Email or Roll Number"
            });
        }

        const isMatch = await comparePassword(user, password);

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid Password"
            });
        }

        if (user.status !== "active") {
            return res.status(403).json({
                message: "Account is not active. Contact the administrator."
            });
        }

        let resolvedPortal = requestedPortal || getPortalForRole(user.role);

        // If user attempted to login to a portal they're not permitted for,
        // do not block the login entirely. Instead, fallback to the user's
        // actual portal and include a helpful message so frontend can redirect.
        let portalMismatchMessage = null;
        if (requestedPortal && !requestedPortal.allowedRoles.includes(user.role)) {
            const fallbackPortal = getPortalForRole(user.role);
            portalMismatchMessage = `Requested portal (${requestedPortal.label}) not allowed for this account. Redirecting to ${fallbackPortal?.label || 'default portal'}.`;
            resolvedPortal = fallbackPortal;
        }

        user.isOnline = true;
        user.lastLoginAt = new Date();
        if (user.mustChangePassword === undefined) {
            user.mustChangePassword = false;
        }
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
                studentId: user.studentId || null,
                rollNumber: user.rollNumber || null,
                portal: resolvedPortal?.key || null
            },
            jwtSecret,
            { expiresIn: "7d" }
        );

        const responsePayload = {
            token,
            user: safeUser(user),
            portal: resolvedPortal,
            redirectPath: resolvedPortal?.redirectPath || "/home",
            mustChangePassword: Boolean(user.mustChangePassword)
        };

        if (portalMismatchMessage) {
            responsePayload.message = portalMismatchMessage;
        }

        res.json(responsePayload);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// LOGOUT
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;
        const user = await User.findById(req.user.id).select("+password");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        if (!newPassword || newPassword.length < 8) {
            return res.status(400).json({ message: "New password must be at least 8 characters long" });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({ message: "New password and confirm password do not match" });
        }

        if (currentPassword || user.mustChangePassword) {
            const isValid = await comparePassword(user, currentPassword);
            if (!isValid) {
                return res.status(400).json({ message: "Current password is incorrect" });
            }
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.mustChangePassword = false;
        await user.save();

        res.json({
            success: true,
            message: "Password changed successfully"
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.logout = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.user.id,
            { isOnline: false },
            { returnDocument: "after" }
        );

        let faculty = null;
        if (user?.facultyId) {
            faculty = await Faculty.findByIdAndUpdate(
                user.facultyId,
                { isOnline: false, lastLogoutAt: new Date() },
                { returnDocument: "after" }
            );
        }

        if (user && FACULTY_ROLES.includes(user.role)) {
            await createNotification({
                facultyId: faculty?._id,
                facultyName: faculty?.fullName || user.name,
                title: "Faculty logout",
                activityType: "Faculty Logout",
                message: `${faculty?.fullName || user.name} logged out.`,
                actorRole: user.role,
                category: "auth",
                recipientRole: "admin"
            });
        }

        res.json({
            success: true,
            message: "Logged out successfully"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
