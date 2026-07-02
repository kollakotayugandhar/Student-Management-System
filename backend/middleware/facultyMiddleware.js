// Faculty Middleware
// Checks if user has any faculty-related role (faculty, language_teacher, lab_assistant, hod, principal)

const facultyMiddleware = (req, res, next) => {
    try {
        const role = req.user?.role;

        const facultyRoles = ["faculty", "language_teacher", "lab_assistant", "hod", "principal", "admin"];

        if (!facultyRoles.includes(role)) {
            return res.status(403).json({
                success: false,
                message: "Faculty access required"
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

module.exports = facultyMiddleware;
