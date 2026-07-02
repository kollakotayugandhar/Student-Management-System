// Generic Role Middleware
// Checks if user has one of the specified roles

const roleMiddleware = (...allowedRoles) => {
    return (req, res, next) => {
        try {
            const userRole = req.user?.role;

            if (!userRole) {
                return res.status(401).json({
                    success: false,
                    message: "User role not found"
                });
            }

            if (!allowedRoles.includes(userRole)) {
                return res.status(403).json({
                    success: false,
                    message: `Access required for roles: ${allowedRoles.join(", ")}`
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
};

module.exports = roleMiddleware;
