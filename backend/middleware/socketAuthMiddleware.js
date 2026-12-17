const jwt = require("jsonwebtoken");
const User = require("../models/User");

const createSocketAuthMiddleware = (
    findUserById = (id) => User.findById(id).select("name role facultyId studentId status")
) => async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
        return next(new Error("Authentication required"));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await findUserById(decoded.id);
        if (!user || user.status !== "active") {
            return next(new Error("Authentication required"));
        }

        socket.data.user = {
            id: String(user._id),
            role: user.role,
            facultyId: user.facultyId ? String(user.facultyId) : null,
            studentId: user.studentId ? String(user.studentId) : null
        };
        next();
    } catch {
        next(new Error("Authentication required"));
    }
};

module.exports = createSocketAuthMiddleware;
