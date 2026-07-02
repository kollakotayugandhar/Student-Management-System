const Announcement = require("../models/Announcement");
const Attendance = require("../models/Attendance");
const Faculty = require("../models/Faculty");
const Result = require("../models/Result");
const Student = require("../models/Student");
const Subject = require("../models/Subject");
const SubjectAllocation = require("../models/SubjectAllocation");
const TeachingMaterial = require("../models/TeachingMaterial");
const Timetable = require("../models/Timetable");
const { createNotification } = require("../services/notificationService");

const LANGUAGES = ["English", "Telugu", "Hindi", "Sanskrit", "French"];

const resolveFacultyId = (req) => req.params.facultyId || req.body.facultyId || req.query.facultyId || req.user?.facultyId;

exports.getLanguages = async (req, res) => {
    res.json({
        success: true,
        data: LANGUAGES
    });
};

exports.getLanguageTeacherDashboard = async (req, res) => {
    try {
        const facultyId = resolveFacultyId(req);

        if (!facultyId) {
            return res.status(400).json({
                success: false,
                message: "Faculty ID is required"
            });
        }

        const faculty = await Faculty.findById(facultyId).select("-bankDetails");
        if (!faculty) {
            return res.status(404).json({
                success: false,
                message: "Faculty not found"
            });
        }

        const allocations = await SubjectAllocation.find({ faculty: facultyId, status: "active" })
            .populate("subject")
            .populate("assignedStudents", "name rollNumber course year")
            .sort({ createdAt: -1 });

        const allocationStudentIds = allocations.flatMap((allocation) => allocation.assignedStudents.map((student) => student._id));
        const uniqueStudentIds = [...new Set(allocationStudentIds.map((id) => id.toString()))];

        const [timetable, materials, announcements, attendanceCount, marksCount, studentsCount, languageSubjects] = await Promise.all([
            Timetable.find({ faculty: facultyId, status: "active" })
                .populate("subject", "subjectName subjectCode language")
                .sort({ dayOfWeek: 1, startTime: 1 }),
            TeachingMaterial.find({ faculty: facultyId, status: "active" }).sort({ createdAt: -1 }).limit(6),
            Announcement.find({ faculty: facultyId, status: "active" }).sort({ createdAt: -1 }).limit(6),
            Attendance.countDocuments({ faculty: facultyId }),
            Result.countDocuments({ faculty: facultyId }),
            uniqueStudentIds.length > 0 ? uniqueStudentIds.length : Student.countDocuments({ course: faculty.department, status: "active" }),
            Subject.find({ category: "language", status: "active" }).sort({ language: 1, subjectName: 1 })
        ]);

        res.json({
            success: true,
            data: {
                faculty,
                languages: LANGUAGES,
                summary: {
                    allocations: allocations.length,
                    students: studentsCount,
                    materials: materials.length,
                    announcements: announcements.length,
                    attendanceSubmissions: attendanceCount,
                    marksSubmissions: marksCount
                },
                allocations,
                timetable,
                materials,
                announcements,
                languageSubjects
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.uploadTeachingMaterial = async (req, res) => {
    try {
        const facultyId = resolveFacultyId(req);
        const {
            title,
            materialType,
            language,
            subject,
            subjectName,
            department,
            semester,
            section,
            description,
            dueDate
        } = req.body;

        if (!facultyId || !title || !materialType || !language) {
            return res.status(400).json({
                success: false,
                message: "Faculty, title, material type, and language are required"
            });
        }

        const faculty = await Faculty.findById(facultyId);
        if (!faculty) {
            return res.status(404).json({
                success: false,
                message: "Faculty not found"
            });
        }

        const material = await TeachingMaterial.create({
            title,
            materialType,
            language,
            subject: subject || undefined,
            subjectName,
            faculty: facultyId,
            department: department || faculty.department,
            semester: semester ? Number(semester) : undefined,
            section,
            description,
            dueDate: dueDate ? new Date(dueDate) : undefined,
            fileUrl: req.file ? `/uploads/language-materials/${req.file.filename}` : "",
            originalFileName: req.file?.originalname || ""
        });

        await createNotification({
            facultyId: faculty._id,
            facultyName: faculty.fullName,
            title: materialType === "assignment" ? "Assignment uploaded" : "Notes uploaded",
            activityType: materialType === "assignment" ? "Assignment Upload" : "Notes Upload",
            message: `${faculty.fullName} uploaded ${materialType}: ${title}.`,
            actorRole: req.user?.role || "language_teacher",
            category: "material",
            recipientRole: "admin"
        });

        res.status(201).json({
            success: true,
            message: "Teaching material uploaded successfully",
            data: material
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getTeachingMaterials = async (req, res) => {
    try {
        const { facultyId, materialType, language, department, semester } = req.query;
        const filter = { status: "active" };

        if (facultyId) filter.faculty = facultyId;
        if (materialType) filter.materialType = materialType;
        if (language) filter.language = language;
        if (department) filter.department = department;
        if (semester) filter.semester = Number(semester);

        const materials = await TeachingMaterial.find(filter)
            .populate("faculty", "fullName employeeId department")
            .populate("subject", "subjectName subjectCode language")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: materials
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.createAnnouncement = async (req, res) => {
    try {
        const facultyId = resolveFacultyId(req);
        const {
            title,
            message,
            language = "All",
            subject,
            department,
            semester,
            section,
            priority,
            audience,
            expiresAt
        } = req.body;

        if (!facultyId || !title || !message) {
            return res.status(400).json({
                success: false,
                message: "Faculty, title, and message are required"
            });
        }

        const faculty = await Faculty.findById(facultyId);
        if (!faculty) {
            return res.status(404).json({
                success: false,
                message: "Faculty not found"
            });
        }

        const announcement = await Announcement.create({
            title,
            message,
            language,
            subject: subject || undefined,
            faculty: facultyId,
            department: department || faculty.department,
            semester: semester ? Number(semester) : undefined,
            section,
            priority,
            audience,
            expiresAt: expiresAt ? new Date(expiresAt) : undefined
        });

        await createNotification({
            facultyId: faculty._id,
            facultyName: faculty.fullName,
            title: "Announcement sent",
            activityType: "Announcement Sent",
            message: `${faculty.fullName} sent announcement: ${title}.`,
            actorRole: req.user?.role || "language_teacher",
            category: "announcement",
            recipientRole: "admin"
        });

        res.status(201).json({
            success: true,
            message: "Announcement sent successfully",
            data: announcement
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getAnnouncements = async (req, res) => {
    try {
        const { facultyId, language, department, semester, audience } = req.query;
        const filter = { status: "active" };

        if (facultyId) filter.faculty = facultyId;
        if (language) filter.language = { $in: [language, "All"] };
        if (department) filter.department = department;
        if (semester) filter.semester = Number(semester);
        if (audience) filter.audience = audience;

        const announcements = await Announcement.find(filter)
            .populate("faculty", "fullName employeeId department")
            .populate("subject", "subjectName subjectCode language")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: announcements
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
