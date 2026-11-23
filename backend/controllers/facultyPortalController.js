const Student = require("../models/Student");
const mongoose = require("mongoose");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const TeachingMaterial = require("../models/TeachingMaterial");
const Faculty = require("../models/Faculty");
const Leave = require("../models/Leave");
const Salary = require("../models/Salary");
const Timetable = require("../models/Timetable");
const SubjectAllocation = require("../models/SubjectAllocation");
const Subject = require("../models/Subject");
const { getFacultyAllowedStudentIds } = require("../utils/academicAccess");
const facultyRoles = ["faculty", "language_teacher", "lab_assistant", "hod", "principal"];

const attendanceLookup = (studentId, subject, dateKey) => {
    const start = new Date(`${dateKey}T00:00:00.000Z`);
    return {
        studentId,
        subject,
        $or: [
            { dateKey },
            { date: { $gte: start, $lt: new Date(start.getTime() + 24 * 60 * 60 * 1000) } }
        ]
    };
};

const departmentPattern = (department) => new RegExp(
    `^${String(department || "General").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
    "i"
);

const ensureFacultyPortalAllocation = async (facultyRecord) => {
    let existing = await SubjectAllocation.find({ faculty: facultyRecord._id, status: "active" })
        .populate("subject")
        .populate("assignedStudents", "name rollNumber course year section department")
        .lean();
    const departmentSubjects = await Subject.find({
        department: departmentPattern(facultyRecord.department),
        status: "active"
    }).sort({ semester: 1, subjectName: 1 });

    if (existing.length && departmentSubjects.length) {
        const departmentSubjectIds = new Set(departmentSubjects.map((subject) => String(subject._id)));
        const existingSubjectIds = new Set(existing.map((allocation) => String(allocation.subject?._id || allocation.subject)));
        const placeholderIds = existing
            .filter((allocation) => {
                const subject = allocation.subject;
                const isDepartmentPlaceholder = String(subject?.subjectName || "").trim().toLowerCase() === String(facultyRecord.department || "").trim().toLowerCase();
                const isGeneratedPlaceholder = subject?.subjectCode?.startsWith("FAC-");
                return (isDepartmentPlaceholder || isGeneratedPlaceholder) && !departmentSubjectIds.has(String(subject?._id));
            })
            .map((allocation) => allocation._id);

        if (placeholderIds.length) {
            await SubjectAllocation.updateMany({ _id: { $in: placeholderIds } }, { $set: { status: "inactive" } });
        }

        const missingSubjects = departmentSubjects.filter((subject) => !existingSubjectIds.has(String(subject._id)));
        if (missingSubjects.length) {
            await SubjectAllocation.insertMany(missingSubjects.map((subject) => ({
                subject: subject._id,
                faculty: facultyRecord._id,
                department: facultyRecord.department || "General",
                semester: subject.semester || 1,
                section: "A",
                className: existing[0].className || facultyRecord.department || "General Class",
                assignedStudents: existing[0].assignedStudents?.map((student) => student._id || student) || [],
                enrolledStudents: existing[0].enrolledStudents || 0,
                academicYear: existing[0].academicYear || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
                status: "active"
            })));
        }

        return SubjectAllocation.find({ faculty: facultyRecord._id, status: "active" })
            .populate("subject")
            .populate("assignedStudents", "name rollNumber course year section department")
            .lean();
    }

    let subjects = departmentSubjects;

    if (!subjects.length) {
        const subjectName = String(facultyRecord.subject || "General Studies").trim();
        const subjectCode = `FAC-${String(facultyRecord.employeeId || facultyRecord._id).replace(/[^A-Za-z0-9]/g, "").slice(-12).toUpperCase()}`;
        let subject = await Subject.findOne({ subjectCode });
        if (!subject) {
            subject = await Subject.create({
                subjectName,
                subjectCode,
                credits: 3,
                department: facultyRecord.department || "General",
                semester: 1,
                category: "core",
                status: "active"
            });
        }
        subjects = [subject];
    }

    let students = await Student.find({
        status: "active",
        $or: [
            { department: facultyRecord.department },
            { course: facultyRecord.department }
        ]
    }).select("_id name rollNumber course year section department");

    if (!students.length) {
        students = await Student.find({ status: "active" })
            .select("_id name rollNumber course year section department");
    }

    await SubjectAllocation.insertMany(subjects.map((subject) => ({
        subject: subject._id,
        faculty: facultyRecord._id,
        department: facultyRecord.department || "General",
        semester: subject.semester || 1,
        section: "A",
        className: students.length ? (facultyRecord.department || "General Class") : "All Students",
        assignedStudents: students.map((student) => student._id),
        enrolledStudents: students.length,
        academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
        status: "active"
    })));

    return SubjectAllocation.find({ faculty: facultyRecord._id, status: "active" })
        .populate("subject")
        .populate("assignedStudents", "name rollNumber course year section department")
        .lean();
};

const findFaculty = (facultyId) => {
    const query = /^[a-f\d]{24}$/i.test(String(facultyId))
        ? { $or: [{ _id: facultyId }, { employeeId: facultyId }] }
        : { employeeId: facultyId };

    return Faculty.findOne(query);
};

exports.getFacultyDashboard = async (req, res) => {
    try {
        const requestedFacultyId = req.params.facultyId || req.user?.facultyId;
        if (!requestedFacultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const facultyRecord = await findFaculty(requestedFacultyId);
        if (!facultyRecord) {
            return res.status(404).json({ success: false, message: "Faculty not found" });
        }
        if (facultyRoles.includes(req.user?.role) && String(req.user.facultyId) !== String(facultyRecord._id)) {
            return res.status(403).json({ success: false, message: "You can only access your own faculty portal" });
        }
        const facultyId = facultyRecord._id;

        const allocations = await ensureFacultyPortalAllocation(facultyRecord);

        const allowedStudentIds = getFacultyAllowedStudentIds(allocations, facultyId);

        const [faculty, students, attendance, marks, assignments, leaveRecords, salary, timetable] = await Promise.all([
            Faculty.findById(facultyId).lean(),
            Student.find({ _id: { $in: allowedStudentIds.length ? allowedStudentIds : [null] }, status: "active" }).limit(10).lean(),
            Attendance.find({ faculty: facultyId, studentId: { $in: allowedStudentIds.length ? allowedStudentIds : [null] } }).sort({ createdAt: -1 }).limit(10),
            Result.find({ faculty: facultyId, studentId: { $in: allowedStudentIds.length ? allowedStudentIds : [null] } }).sort({ createdAt: -1 }).limit(10),
            TeachingMaterial.find({
                status: "active",
                faculty: facultyId,
                $or: [
                    { department: { $exists: true } },
                    { subject: { $in: allocations.map((allocation) => allocation.subject?._id || allocation.subject).filter(Boolean) } }
                ]
            }).sort({ dueDate: 1, createdAt: -1 }).limit(10),
            Leave.find({ facultyId }).sort({ createdAt: -1 }).limit(10),
            Salary.find({ facultyId }).sort({ createdAt: -1 }).limit(10),
            Timetable.find({ faculty: facultyId }).sort({ dayOfWeek: 1, startTime: 1 }).limit(10)
        ]);

        res.json({
            success: true,
            data: {
                faculty,
                allocations,
                students,
                attendance,
                marks,
                assignments,
                leaveRecords,
                salary,
                timetable
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.markFacultyAttendance = async (req, res) => {
    try {
        const { studentId, status = "Present", subject = "General", date } = req.body;
        const requestedFacultyId = req.params.facultyId || req.user?.facultyId;
        if (!studentId || !requestedFacultyId) {
            return res.status(400).json({ success: false, message: "Student and faculty are required" });
        }

        const facultyRecord = await findFaculty(requestedFacultyId);
        if (!facultyRecord) {
            return res.status(404).json({ success: false, message: "Faculty not found" });
        }
        if (facultyRoles.includes(req.user?.role) && String(req.user.facultyId) !== String(facultyRecord._id)) {
            return res.status(403).json({ success: false, message: "You can only mark attendance from your own faculty account" });
        }

        const dateKey = date ? String(date).slice(0, 10) : new Date().toISOString().slice(0, 10);
        const storedDate = new Date(`${dateKey}T00:00:00.000Z`);
        const studentQuery = mongoose.Types.ObjectId.isValid(studentId)
            ? { $or: [{ _id: studentId }, { studentId }, { rollNumber: studentId }] }
            : { $or: [{ studentId }, { rollNumber: studentId }] };
        const studentRecord = await Student.findOne(studentQuery);
        if (!studentRecord) {
            return res.status(404).json({ success: false, message: "Student not found" });
        }

        const facultyId = facultyRecord._id;
        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" }).populate("subject", "subjectName subjectCode").lean();
        const allowedStudentIds = getFacultyAllowedStudentIds(allocations, facultyId);

        if (!allowedStudentIds.includes(String(studentRecord._id))) {
            return res.status(403).json({ success: false, message: "You are not assigned to this student or subject" });
        }

        const allocation = allocations.find((item) => {
            const name = item.subject?.subjectName || item.subject?.subjectCode || String(item.subject?._id || item.subject);
            return String(name).toLowerCase() === String(subject).toLowerCase() && allowedStudentIds.includes(String(studentRecord._id));
        });
        if (!allocation) {
            return res.status(403).json({ success: false, message: "You are not assigned to this student or subject" });
        }

        const attendance = await Attendance.findOneAndUpdate(
            attendanceLookup(studentRecord._id, subject, dateKey),
            {
                $set: {
                    faculty: facultyId,
                    allocation: allocation._id,
                    className: allocation.className || studentRecord.course || "",
                    section: String(allocation.section || studentRecord.section || "A").toUpperCase(),
                    status,
                    date: storedDate,
                    dateKey,
                    month: storedDate.toLocaleString("en-US", { month: "long", timeZone: "UTC" }),
                    year: Number(dateKey.slice(0, 4))
                },
                $setOnInsert: { studentId: studentRecord._id, subject }
            },
            { returnDocument: "after", upsert: true, runValidators: true }
        );

        res.status(201).json({ success: true, data: attendance });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.uploadMarks = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const { studentId, semester, subject, marks } = req.body;
        if (!studentId || !subject || marks === undefined) {
            return res.status(400).json({ success: false, message: "Student, subject, and marks are required" });
        }

        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" })
            .populate("subject", "subjectName subjectCode")
            .lean();
        const allowedStudentIds = getFacultyAllowedStudentIds(allocations, facultyId);

        if (!allowedStudentIds.includes(String(studentId))) {
            return res.status(403).json({ success: false, message: "You are not assigned to this student or subject" });
        }

        const student = await Student.findOne({ _id: studentId, status: "active" });
        if (!student) {
            return res.status(404).json({ success: false, message: "Active student not found" });
        }

        const allocation = allocations.find((item) => {
            const subjectValue = item.subject?.subjectName || item.subject?.subjectCode || String(item.subject?._id || item.subject);
            return String(subjectValue).toLowerCase() === String(subject).trim().toLowerCase();
        });
        if (!allocation) {
            return res.status(403).json({ success: false, message: "You are not assigned to this subject" });
        }

        const subjectName = allocation.subject?.subjectName || allocation.subject?.subjectCode || String(subject).trim();

        const result = await Result.create({
            studentId: student._id,
            studentName: student.name,
            rollNumber: student.rollNumber,
            branch: student.department || student.course,
            semester: String(student.semester || semester || student.year),
            subject: subjectName,
            marks: Number(marks),
            faculty: facultyId,
            allocation: allocation._id
        });

        await result.populate("studentId", "name rollNumber course year semester section department");
        res.status(201).json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.uploadAssignment = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const { title, description, dueDate, department, semester } = req.body;
        if (!title) {
            return res.status(400).json({ success: false, message: "Assignment title is required" });
        }

        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" }).lean();
        const allocationSubjects = allocations.map((allocation) => allocation.subject).filter(Boolean);

        const assignment = await TeachingMaterial.create({
            title,
            description,
            dueDate: dueDate ? new Date(dueDate) : undefined,
            materialType: "assignment",
            faculty: facultyId,
            subject: allocationSubjects[0] || undefined,
            department,
            semester,
            status: "active"
        });

        res.status(201).json({ success: true, data: assignment });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.uploadNotes = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const { title, description, department, semester } = req.body;
        if (!title) {
            return res.status(400).json({ success: false, message: "Note title is required" });
        }

        const note = await TeachingMaterial.create({
            title,
            description,
            materialType: "note",
            faculty: facultyId,
            department,
            semester,
            status: "active"
        });

        res.status(201).json({ success: true, data: note });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createExam = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const { title, subject, examDate, totalMarks } = req.body;
        if (!title || !subject) {
            return res.status(400).json({ success: false, message: "Exam title and subject are required" });
        }

        const exam = {
            title,
            subject,
            examDate: examDate ? new Date(examDate) : new Date(),
            totalMarks: Number(totalMarks || 100),
            facultyId
        };

        res.status(201).json({ success: true, data: exam });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.applyFacultyLeave = async (req, res) => {
    try {
        const facultyId = req.params.facultyId || req.user?.facultyId;
        if (!facultyId) {
            return res.status(400).json({ success: false, message: "Faculty ID is required" });
        }

        const { reason, fromDate, toDate } = req.body;
        if (!reason || !fromDate || !toDate) {
            return res.status(400).json({ success: false, message: "Reason and dates are required" });
        }

        const leave = await Leave.create({ facultyId, reason, fromDate, toDate, status: "pending" });
        res.status(201).json({ success: true, data: leave });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
