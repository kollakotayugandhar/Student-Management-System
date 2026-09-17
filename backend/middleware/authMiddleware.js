const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
    try {

        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                message: "Not authorized, no token"
            });
        }

        const token = authHeader.split(" ")[1];

        const jwtSecret = process.env.JWT_SECRET || "secretkey";

        const decoded = jwt.verify(token, jwtSecret);

        const user = await User.findById(decoded.id).select("name email role facultyId studentId rollNumber status");

        if (!user) {
            return res.status(401).json({ message: "User not found" });
        }

        if (user.status !== "active") {
            return res.status(403).json({ message: "Account is not active" });
        }

        req.user = {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            facultyId: user.facultyId,
            studentId: user.studentId || decoded.studentId || null,
            rollNumber: user.rollNumber || decoded.rollNumber || null,
            status: user.status,
            portal: decoded.portal || null
        };

        next();

    } catch (error) {

        return res.status(401).json({
            message: error.message
        });

    }
};

module.exports = protect;
