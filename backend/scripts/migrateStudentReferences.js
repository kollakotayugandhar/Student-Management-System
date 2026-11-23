require("dotenv").config();
const mongoose = require("mongoose");
const Student = require("../models/Student");
const User = require("../models/User");
const Result = require("../models/Result");

const main = async () => {
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI must be configured before migrating student references");
    }

    await mongoose.connect(process.env.MONGO_URI);
    let linkedStudentAccounts = 0;
    let linkedResults = 0;
    let skippedAmbiguous = 0;

    const unlinkedStudents = await Student.find({ $or: [{ userId: null }, { userId: { $exists: false } }] })
        .select("_id email rollNumber status");

    for (const student of unlinkedStudents) {
        const identityMatches = [
            ...(student.rollNumber ? [{ rollNumber: student.rollNumber }] : []),
            ...(student.email ? [{ email: student.email.toLowerCase() }] : [])
        ];
        if (!identityMatches.length) continue;

        const users = await User.find({ role: "student", $or: identityMatches }).select("_id studentId status").limit(2);
        if (users.length !== 1) {
            if (users.length > 1) skippedAmbiguous += 1;
            continue;
        }

        const user = users[0];
        if (user.studentId && String(user.studentId) !== String(student._id)) {
            skippedAmbiguous += 1;
            continue;
        }

        await Student.updateOne(
            { _id: student._id, $or: [{ userId: null }, { userId: { $exists: false } }] },
            { $set: { userId: user._id } }
        );
        await User.updateOne(
            { _id: user._id, $or: [{ studentId: null }, { studentId: { $exists: false } }] },
            { $set: { studentId: student._id, status: student.status === "inactive" ? "inactive" : user.status } }
        );
        linkedStudentAccounts += 1;
    }

    const unlinkedResults = await Result.find({
        $or: [{ studentId: null }, { studentId: { $exists: false } }],
        rollNumber: { $nin: [null, ""] }
    }).select("_id rollNumber");

    for (const result of unlinkedResults) {
        const students = await Student.find({ rollNumber: String(result.rollNumber).trim() }).select("_id name").limit(2);
        if (students.length !== 1) {
            if (students.length > 1) skippedAmbiguous += 1;
            continue;
        }

        await Result.updateOne(
            { _id: result._id, $or: [{ studentId: null }, { studentId: { $exists: false } }] },
            { $set: { studentId: students[0]._id, studentName: students[0].name } }
        );
        linkedResults += 1;
    }

    console.log(JSON.stringify({ linkedStudentAccounts, linkedResults, skippedAmbiguous }, null, 2));
};

main()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState) await mongoose.disconnect();
    });