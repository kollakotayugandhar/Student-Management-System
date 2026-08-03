// HOD (Head of Department) Middleware
// Checks if user has HOD role
const { isHodAccessRole } = require("../utils/roles");

const hodMiddleware = (req, res, next) => {
    try {
        const role = req.user?.role;

        if (!isHodAccessRole(role)) {
            return res.status(403).json({
                success: false,
                message: "HOD or Principal access required"
            });
        }

        next();
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = hodMiddleware;
