const ActivityLog = require("../models/ActivityLog");
const Notification = require("../models/Notification");
const { emitToAdmins, emitToFaculty, emitToRole, emitToStudent } = require("./socketService");

const createNotification = async ({
    studentId,
    studentName,
    facultyId,
    facultyName,
    title,
    activityType,
    message,
    actorRole = "system",
    category = "system",
    recipientRole = "admin",
    recipientUserId
}) => {
    const notification = await Notification.create({
        studentId,
        studentName,
        facultyId,
        facultyName,
        title,
        activityType,
        message,
        actorRole,
        category,
        recipientRole,
        recipientUserId
    });

    const populated = await Notification.findById(notification._id)
        .populate("studentId", "name rollNumber email photo")
        .populate("facultyId", "fullName employeeId department facultyRole languageSpecialization");

    if (recipientRole === "admin") {
        emitToAdmins("notification:new", populated);
    } else if (recipientRole === "all") {
        emitToAdmins("notification:new", populated);
        emitToRole("all", "notification:new", populated);
    } else if (recipientRole === "faculty" || recipientRole === "hod" || recipientRole === "language_teacher" || recipientRole === "principal") {
        if (facultyId) {
            emitToFaculty(facultyId, "notification:new", populated);
        }
        emitToRole(recipientRole, "notification:new", populated);
    } else {
        emitToStudent(studentId, "notification:new", populated);
    }

    return populated;
};

const logActivity = async ({
    student,
    faculty,
    user,
    activityType,
    message,
    category = "system",
    notifyAdmin = true,
    notifyStudent = false
}) => {
    const studentId = student?._id;
    const studentName = student?.name || user?.name || "Student";
    const facultyId = faculty?._id;
    const facultyName = faculty?.fullName || "";
    const log = await ActivityLog.create({
        studentId,
        studentName,
        facultyId,
        facultyName,
        activityType,
        message,
        actorRole: user?.role || "system",
        actorUserId: user?.id
    });

    if (notifyAdmin) {
        await createNotification({
            studentId,
            studentName,
            facultyId,
            facultyName,
            activityType,
            message,
            actorRole: user?.role || "system",
            category,
            recipientRole: "admin"
        });
    }

    if (notifyStudent && studentId) {
        await createNotification({
            studentId,
            studentName,
            activityType,
            message,
            actorRole: user?.role || "system",
            category,
            recipientRole: "student",
            recipientUserId: student?.userId
        });
    }

    emitToAdmins("activity:new", log);
    return log;
};

module.exports = {
    createNotification,
    logActivity
};
