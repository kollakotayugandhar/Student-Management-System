const User = require("../models/User");
const Faculty = require("../models/Faculty");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createNotification } = require("../services/notificationService");

// REGISTER
exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const userExists = await User.findOne({ email });

        if (userExists) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword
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

        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(400).json({
                message: "Invalid Email"
            });
        }

        let isMatch = false;
        const looksLikeHash = typeof user.password === 'string' && /^\$2[aby]\$\d{2}\$/.test(user.password);

        if (looksLikeHash) {
            isMatch = await bcrypt.compare(password, user.password);
        } else {
            if (password === user.password) {
                isMatch = true;
                const newHash = await bcrypt.hash(password, 10);
                try {
                    user.password = newHash;
                    await user.save();
                    console.log("Upgraded legacy plaintext password to bcrypt for user:", user.email);
                } catch (upgradeError) {
                    console.log("Failed to upgrade password hash:", upgradeError.message);
                }
            }
        }

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid Password"
            });
        }

        const jwtSecret = process.env.JWT_SECRET || "secretkey";
        user.isOnline = true;
        user.lastLoginAt = new Date();
        await user.save();

        let faculty = null;
        if (user.facultyId) {
            faculty = await Faculty.findByIdAndUpdate(
                user.facultyId,
                { isOnline: true, lastLoginAt: new Date() },
                { new: true }
            );
        }

        if (["faculty", "language_teacher", "hod", "principal", "lab_assistant"].includes(user.role)) {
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
            { id: user._id, role: user.role, facultyId: user.facultyId },
            jwtSecret,
            { expiresIn: "7d" }
        );

        const tokenPreview = token ? `${token.slice(0, 10)}...` : null;
        console.log("Issued token preview (authController):", tokenPreview);

        res.json({
            token,
            user: {
                _id: user._id,
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                facultyId: user.facultyId
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// LOGOUT
exports.logout = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.user.id,
            { isOnline: false },
            { new: true }
        );

        let faculty = null;
        if (user?.facultyId) {
            faculty = await Faculty.findByIdAndUpdate(
                user.facultyId,
                { isOnline: false, lastLogoutAt: new Date() },
                { new: true }
            );
        }

        if (user && ["faculty", "language_teacher", "hod", "principal", "lab_assistant"].includes(user.role)) {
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
