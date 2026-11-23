const Student = require("../models/Student");
const SubjectAllocation = require("../models/SubjectAllocation");

const getMatchingAllocationFilter = (student) => {
    const semester = Number(student.semester || student.year);
    const section = String(student.section || "A").toUpperCase();

    return {
        status: "active",
        department: student.department,
        semester,
        section
    };
};

const syncStudentToAllocations = async (student) => {
    if (!student?._id) return;
    const filter = getMatchingAllocationFilter(student);
    const assignedAllocations = await SubjectAllocation.find({
        assignedStudents: student._id,
        status: "active"
    });
    for (const allocation of assignedAllocations) {
        const stillMatches =
            student.status === "active" &&
            allocation.department === filter.department &&
            Number(allocation.semester) === filter.semester &&
            String(allocation.section || "A").toUpperCase() === filter.section;
        if (!stillMatches) {
            allocation.assignedStudents = (allocation.assignedStudents || []).filter(
                (assignedStudentId) => String(assignedStudentId._id || assignedStudentId) !== String(student._id)
            );
            allocation.enrolledStudents = allocation.assignedStudents.length;
            await allocation.save();
        }
    }

    if (student.status !== "active" || !filter.department || !filter.semester) return;
    await SubjectAllocation.updateMany(
        { ...filter, assignedStudents: { $ne: student._id } },
        { $addToSet: { assignedStudents: student._id }, $inc: { enrolledStudents: 1 } }
    );
};

const syncAllocationToStudents = async (allocation) => {
    const semester = Number(allocation.semester);
    const section = String(allocation.section || "A").toUpperCase();
    const students = await Student.find({
        status: "active",
        semester,
        section,
        department: allocation.department
    }).select("_id");
    const studentIds = students.map((student) => student._id);
    if (!studentIds.length) return allocation;
    const assignedIds = new Set((allocation.assignedStudents || []).map((studentId) => String(studentId._id || studentId)));
    const additionalCount = studentIds.filter((studentId) => !assignedIds.has(String(studentId))).length;

    return SubjectAllocation.findByIdAndUpdate(
        allocation._id,
        {
            $addToSet: { assignedStudents: { $each: studentIds } },
            $set: { enrolledStudents: assignedIds.size + additionalCount }
        },
        { returnDocument: "after" }
    );
};

module.exports = { syncAllocationToStudents, syncStudentToAllocations };