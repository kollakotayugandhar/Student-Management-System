const { isAdminRole } = require("../utils/roles");

const adminOnly = (req, res, next) => {

    const role = req.user?.role;

    if (!isAdminRole(role)) {
        return res.status(403).json({ message: "Admin only access" });
    }

    next();
};

module.exports = adminOnly;
