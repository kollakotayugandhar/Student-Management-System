const Faculty = require("../models/Faculty");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const validators = require("../utils/validators");

const ensureDemoFaculty = async () => {
    const demoFaculty = [
        {
            fullName: "Anita Sharma",
            email: "anita.sharma.demo@college.local",
            employeeId: "FAC-DEMO-001",
            department: "Computer Science",
            designation: "Assistant Professor",
            subject: "Data Structures"
        },
        {
            fullName: "Rahul Verma",
            email: "rahul.verma.demo@college.local",
            employeeId: "FAC-DEMO-002",
            department: "Information Technology",
            designation: "Lecturer",
            subject: "Database Systems"
        },
        {
            fullName: "Meera Nair",
            email: "meera.nair.demo@college.local",
            employeeId: "FAC-DEMO-003",
            department: "Business Administration",
            designation: "Professor",
            subject: "Business Management"
        }
    ];

    for (const demo of demoFaculty) {
        const existingFaculty = await Faculty.findOne({ employeeId: demo.employeeId });
        if (existingFaculty) continue;

        const user = await User.create({
            name: demo.fullName,
            email: demo.email,
            password: await bcrypt.hash("Demo@12345", 10),
            role: "faculty",
            status: "active"
        });

        const faculty = await Faculty.create({
            ...demo,
            userId: user._id,
            phone: "9000000000",
            gender: "Other",
            dateOfBirth: new Date("1990-01-01"),
            qualification: "Master's Degree",
            experience: 5,
            joiningDate: new Date(),
            facultyRole: "faculty",
            status: "active"
        });

        user.facultyId = faculty._id;
        await user.save();
    }
};

// ==================== FACULTY MANAGEMENT CONTROLLER ====================

// CREATE FACULTY
exports.createFaculty = async (req, res) => {
    try {
        // Validate input
        const validation = validators.validateFacultyInput(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.errors
            });
        }

        const {
            fullName,
            email,
            password,
            phone,
            gender,
            dateOfBirth,
            employeeId,
            department,
            designation,
            subject,
            qualification,
            experience,
            joiningDate,
            aadhaarNumber,
            panNumber,
            bankDetails,
            facultyRole,
            languageSpecialization
        } = req.body;

        // Check if email already exists
        const existingEmail = await User.findOne({ email: email.toLowerCase() });
        if (existingEmail) {
            return res.status(400).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Check if employee ID already exists
        const existingEmployeeId = await Faculty.findOne({ employeeId });
        if (existingEmployeeId) {
            return res.status(400).json({
                success: false,
                message: "Employee ID already exists"
            });
        }

        // Validate password
        if (!validators.isValidPassword(password)) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters long"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create User document first
        const user = await User.create({
            name: fullName,
            email: email.toLowerCase(),
            password: hashedPassword,
            role: facultyRole || "faculty",
            status: "active"
        });

        // Create Faculty document
        const faculty = await Faculty.create({
            userId: user._id,
            fullName,
            email: email.toLowerCase(),
            phone,
            gender,
            dateOfBirth,
            employeeId,
            department,
            designation,
            subject,
            qualification,
            experience,
            joiningDate,
            aadhaarNumber,
            panNumber,
            bankDetails,
            facultyRole: facultyRole || "faculty",
            languageSpecialization: languageSpecialization || null,
            status: "active"
        });

        // Update user with facultyId reference
        user.facultyId = faculty._id;
        await user.save();

        // Return created faculty
        res.status(201).json({
            success: true,
            message: "Faculty created successfully",
            faculty: {
                _id: faculty._id,
                fullName: faculty.fullName,
                email: faculty.email,
                employeeId: faculty.employeeId,
                department: faculty.department,
                designation: faculty.designation,
                facultyRole: faculty.facultyRole
            }
        });
    } catch (error) {
        console.error("❌ Create Faculty Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to create faculty",
            error: error.message
        });
    }
};

// GET ALL FACULTY
exports.getAllFaculty = async (req, res) => {
    try {
        await ensureDemoFaculty();

        const {
            page = 1,
            limit = 10,
            department,
            facultyRole,
            search
        } = req.query;

        // Build filter
        let filter = { status: { $ne: "suspended" } };

        if (department) {
            filter.department = department;
        }

        if (facultyRole) {
            filter.facultyRole = facultyRole;
        }

        if (search) {
            filter.$or = [
                { fullName: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
                { employeeId: { $regex: search, $options: "i" } }
            ];
        }

        // Execute query with pagination
        const skip = (page - 1) * limit;
        const faculty = await Faculty.find(filter)
            .skip(skip)
            .limit(parseInt(limit))
            .select("-bankDetails")
            .lean();

        const total = await Faculty.countDocuments(filter);

        res.json({
            success: true,
            message: "Faculty list retrieved successfully",
            data: faculty,
            pagination: {
                total,
                pages: Math.ceil(total / limit),
                currentPage: parseInt(page),
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error("❌ Get Faculty Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch faculty",
            error: error.message
        });
    }
};

// GET SINGLE FACULTY
exports.getFacultyById = async (req, res) => {
    try {
        const { id } = req.params;

        const faculty = await Faculty.findById(id)
            .populate("userId", "name email role status");

        if (!faculty) {
            return res.status(404).json({
                success: false,
                message: "Faculty not found"
            });
        }

        res.json({
            success: true,
            message: "Faculty retrieved successfully",
            data: faculty
        });
    } catch (error) {
        console.error("❌ Get Faculty Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch faculty",
            error: error.message
        });
    }
};

// UPDATE FACULTY
exports.updateFaculty = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Don't allow email and employeeId update for now
        if (updateData.email || updateData.employeeId) {
            return res.status(400).json({
                success: false,
                message: "Email and Employee ID cannot be updated"
            });
        }

        // Validate input if provided
        if (Object.keys(updateData).length > 0) {
            const validation = validators.validateFacultyInput(updateData);
            if (!validation.isValid) {
                return res.status(400).json({
                    success: false,
                    message: "Validation failed",
                    errors: validation.errors
                });
            }
        }

        const faculty = await Faculty.findByIdAndUpdate(
            id,
            updateData,
            { returnDocument: "after", runValidators: true }
        );

        if (!faculty) {
            return res.status(404).json({
                success: false,
                message: "Faculty not found"
            });
        }

        res.json({
            success: true,
            message: "Faculty updated successfully",
            data: faculty
        });
    } catch (error) {
        console.error("❌ Update Faculty Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update faculty",
            error: error.message
        });
    }
};

// DELETE FACULTY
exports.deleteFaculty = async (req, res) => {
    try {
        const { id } = req.params;

        // Soft delete - set status to inactive
        const faculty = await Faculty.findByIdAndUpdate(
            id,
            { status: "inactive" },
            { returnDocument: "after" }
        );

        if (!faculty) {
            return res.status(404).json({
                success: false,
                message: "Faculty not found"
            });
        }

        // Disable associated user
        await User.findByIdAndUpdate(faculty.userId, { status: "inactive" });

        res.json({
            success: true,
            message: "Faculty deleted successfully"
        });
    } catch (error) {
        console.error("❌ Delete Faculty Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete faculty",
            error: error.message
        });
    }
};

// GET FACULTY BY DEPARTMENT
exports.getFacultyByDepartment = async (req, res) => {
    try {
        const { department } = req.params;

        const faculty = await Faculty.find({ 
            department,
            status: { $ne: "suspended" }
        }).select("-bankDetails").lean();

        res.json({
            success: true,
            message: "Faculty list retrieved successfully",
            data: faculty
        });
    } catch (error) {
        console.error("❌ Get Faculty Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch faculty",
            error: error.message
        });
    }
};

// GET LANGUAGE TEACHERS
exports.getLanguageTeachers = async (req, res) => {
    try {
        const { language } = req.query;

        let filter = { facultyRole: "language_teacher", status: { $ne: "suspended" } };

        if (language) {
            filter.languageSpecialization = language;
        }

        const teachers = await Faculty.find(filter).select("-bankDetails").lean();

        res.json({
            success: true,
            message: "Language teachers retrieved successfully",
            data: teachers
        });
    } catch (error) {
        console.error("❌ Get Language Teachers Error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch language teachers",
            error: error.message
        });
    }
};

module.exports = exports;
