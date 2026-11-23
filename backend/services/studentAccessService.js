const Student = require("../models/Student");
const { STUDENT_RECORD_VIEW_ROLES, isAdminRole } = require("../utils/roles");

const resolveStudentForUser = async (user) => {
    if (!user || isAdminRole(user.role)) {
        return null;
    }

    const query = {
        $or: [
            { _id: user.studentId },
            { userId: user.id },
            { rollNumber: user.rollNumber },
        ].filter((condition) => Object.values(condition)[0])
    };

    const student = await Student.findOne(query);

    if (student && !student.userId) {
        student.userId = user.id;
        await student.save();
    }

    return student;
};

const userCanAccessStudent = async (user, studentId) => {
    if (STUDENT_RECORD_VIEW_ROLES.includes(user?.role)) {
        return true;
    }

    const student = await Student.findById(studentId).select("userId name email");

    if (!student || !user) {
        return false;
    }

    return String(student.userId || "") === String(user.id || "") ||
        String(student._id) === String(user.studentId || "");
};

const studentRecordFilter = async (req) => {
    if (STUDENT_RECORD_VIEW_ROLES.includes(req.user?.role)) {
        return {};
    }

    const student = await resolveStudentForUser(req.user);

    if (!student) {
        return { _id: null };
    }

    return { _id: student._id };
};

const ownedStudentIdFilter = async (req) => {
    if (STUDENT_RECORD_VIEW_ROLES.includes(req.user?.role)) {
        return {};
    }

    const student = await resolveStudentForUser(req.user);

    if (!student) {
        return { studentId: null };
    }

    return { studentId: student._id };
};

module.exports = {
    ownedStudentIdFilter,
    resolveStudentForUser,
    studentRecordFilter,
    userCanAccessStudent
};
