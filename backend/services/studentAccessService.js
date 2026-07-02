const Student = require("../models/Student");

const sameText = (a, b) =>
    Boolean(a && b && String(a).trim().toLowerCase() === String(b).trim().toLowerCase());

const resolveStudentForUser = async (user) => {
    if (!user || user.role === "admin") {
        return null;
    }

    const query = {
        $or: [
            { userId: user.id },
            { email: user.email?.toLowerCase() },
            { name: new RegExp(`^${String(user.name || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }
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
    if (user?.role === "admin") {
        return true;
    }

    const student = await Student.findById(studentId).select("userId name email");

    if (!student || !user) {
        return false;
    }

    if (student.userId && String(student.userId) === String(user.id)) {
        return true;
    }

    return sameText(student.email, user.email) || sameText(student.name, user.name);
};

const studentRecordFilter = async (req) => {
    if (req.user?.role === "admin") {
        return {};
    }

    const student = await resolveStudentForUser(req.user);

    if (!student) {
        return { _id: null };
    }

    return { _id: student._id };
};

const ownedStudentIdFilter = async (req) => {
    if (req.user?.role === "admin") {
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
