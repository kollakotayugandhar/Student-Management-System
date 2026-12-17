const AssignmentSubmission = require("../models/AssignmentSubmission");
const SubjectAllocation = require("../models/SubjectAllocation");
const TeachingMaterial = require("../models/TeachingMaterial");
const { getStudentAllocationFilter } = require("../utils/academicAccess");
const { studentMatchesAllocationClass } = require("./studentEnrollmentService");

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getStudentAssignmentFilter = (student, allocationIds) => {
    const conditions = [];
    if (allocationIds.length) {
        conditions.push({ allocation: { $in: allocationIds } });
    }

    const department = String(student.department || student.course || "").trim();
    const semester = Number(student.semester || student.year);
    if (department && Number.isFinite(semester) && semester > 0) {
        const section = String(student.section || "A").trim();
        const legacyClass = {
            allocation: { $exists: false },
            department: new RegExp(`^${escapeRegex(department)}$`, "i"),
            semester
        };
        if (section.toUpperCase() === "A") {
            legacyClass.$or = [
                { section: new RegExp(`^${escapeRegex(section)}$`, "i") },
                { section: { $exists: false } }
            ];
        } else {
            legacyClass.section = new RegExp(`^${escapeRegex(section)}$`, "i");
        }
        conditions.push(legacyClass);
    }

    return conditions.length ? { $or: conditions } : null;
};

const getStudentAssignments = async (student) => {
    const allocations = await SubjectAllocation.find({
        ...getStudentAllocationFilter(student._id)
    }).lean();
    const matchingAllocations = allocations.filter((allocation) => (
        studentMatchesAllocationClass(student, allocation)
    ));
    const assignmentScope = getStudentAssignmentFilter(
        student,
        matchingAllocations.map((allocation) => allocation._id)
    );
    if (!assignmentScope) return [];

    const assignments = await TeachingMaterial.find({
        materialType: "assignment",
        status: "active",
        ...assignmentScope
    })
        .populate("faculty", "fullName employeeId")
        .populate({ path: "allocation", populate: { path: "subject", select: "subjectName subjectCode" } })
        .sort({ dueDate: 1, createdAt: -1 })
        .limit(50)
        .lean();
    if (!assignments.length) return [];

    const submissions = await AssignmentSubmission.find({
        studentId: student._id,
        assignmentId: { $in: assignments.map((assignment) => assignment._id) }
    }).lean();
    const submissionsByAssignment = new Map(
        submissions.map((submission) => [String(submission.assignmentId), submission])
    );

    return assignments.map((assignment) => ({
        ...assignment,
        submission: submissionsByAssignment.get(String(assignment._id)) || null
    }));
};

const studentCanAccessAssignment = async (student, assignment) => {
    if (assignment.allocation) {
        const allocation = await SubjectAllocation.findOne({
            _id: assignment.allocation,
            status: "active",
            assignedStudents: student._id
        }).lean();
        return Boolean(allocation && studentMatchesAllocationClass(student, allocation));
    }

    return Boolean(
        assignment.department &&
        assignment.semester &&
        studentMatchesAllocationClass(student, assignment)
    );
};

module.exports = {
    getStudentAssignmentFilter,
    getStudentAssignments,
    studentCanAccessAssignment
};
