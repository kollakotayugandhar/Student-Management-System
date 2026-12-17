const Student = require("../models/Student");
const SubjectAllocation = require("../models/SubjectAllocation");

const studentMatchesAllocationClass = (student, allocation) =>
    String(student.department || student.course || "").trim().toLowerCase() ===
        String(allocation.department || "").trim().toLowerCase() &&
    Number(student.semester || student.year) === Number(allocation.semester) &&
    String(student.section || "A").trim().toUpperCase() === String(allocation.section || "A").trim().toUpperCase();

const getMatchingAllocationFilter = (student) => {
    const semester = Number(student.semester || student.year);
    const section = String(student.section || "A").trim().toUpperCase();
    const department = String(student.department || student.course || "").trim();
    const escapedDepartment = department.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const escapedSection = section.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const departmentPattern = new RegExp(`^${escapedDepartment}$`, "i");
    const sectionPattern = new RegExp(`^${escapedSection}$`, "i");

    return {
        status: "active",
        $or: [{ department: departmentPattern }, { course: departmentPattern }],
        semester,
        section: sectionPattern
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
        const stillMatches = student.status === "active" && studentMatchesAllocationClass(student, allocation);
        if (!stillMatches) {
            allocation.assignedStudents = (allocation.assignedStudents || []).filter(
                (assignedStudentId) => String(assignedStudentId._id || assignedStudentId) !== String(student._id)
            );
            allocation.enrolledStudents = allocation.assignedStudents.length;
            await allocation.save();
        }
    }

    if (student.status !== "active" || (!student.department && !student.course) || !filter.semester) return;
    await SubjectAllocation.updateMany(
        { ...filter, assignedStudents: { $ne: student._id } },
        { $addToSet: { assignedStudents: student._id }, $inc: { enrolledStudents: 1 } }
    );
};

const syncAllocationToStudents = async (allocation) => {
    const escapedDepartment = String(allocation.department || "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const departmentPattern = new RegExp(`^${escapedDepartment}$`, "i");
    const students = await Student.find({
        status: "active",
        $or: [{ department: departmentPattern }, { course: departmentPattern }]
    }).select("_id department course semester year section");
    const studentIds = students
        .filter((student) => studentMatchesAllocationClass(student, allocation))
        .map((student) => student._id);

    return SubjectAllocation.findByIdAndUpdate(
        allocation._id,
        {
            $set: { assignedStudents: studentIds, enrolledStudents: studentIds.length }
        },
        { returnDocument: "after" }
    );
};

module.exports = { syncAllocationToStudents, syncStudentToAllocations, studentMatchesAllocationClass };