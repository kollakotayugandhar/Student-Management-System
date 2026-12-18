const bcrypt = require("bcryptjs");
const Student = require("../models/Student");
const Fee = require("../models/Fee");
const User = require("../models/User");
const { seedDemoStudents } = require("../services/demoStudentSeeder");
const { syncStudentToAllocations } = require("../services/studentEnrollmentService");
const { generateUniqueRollNumber } = require("../services/studentIdentityService");
const { studentRecordFilter, userCanAccessStudent, resolveStudentForUser } = require("../services/studentAccessService");
const { isAdminRole } = require("../utils/roles");

const withPendingFees = (student) => {
    const feesTotal = Number(student.feesTotal) || 0;
    const feesPaid = Number(student.feesPaid) || 0;

    return {
        ...student,
        feesTotal,
        feesPaid,
        pendingFees: Math.max(0, feesTotal - feesPaid)
    };
};

const ensureStudentLoginAccount = async (studentPayload) => {
    const email = studentPayload.email ? studentPayload.email.toLowerCase().trim() : null;
    const rollNumber = studentPayload.rollNumber || `STU${Date.now()}`;
    const loginEmail = email || `${rollNumber}@college.local`;
    const defaultPassword = "Student@123";

    let user = await User.findOne({
        $or: [
            { email: loginEmail },
            { rollNumber }
        ]
    }).select("+password");

    if (!user) {
        user = await User.create({
            name: studentPayload.name,
            email: loginEmail,
            rollNumber,
            role: "student",
            password: await bcrypt.hash(defaultPassword, 10),
            status: "active",
            studentId: null,
            mustChangePassword: true
        });
    }

    if (user.role !== "student") {
        throw new Error("This email or roll number already belongs to a non-student account");
    }

    if (!user.rollNumber) {
        user.rollNumber = rollNumber;
    }

    if (!user.email) {
        user.email = loginEmail;
    }

    if (!user.mustChangePassword) {
        user.mustChangePassword = true;
    }

    if (!user.password || !user.password.startsWith("$2")) {
        user.password = await bcrypt.hash(defaultPassword, 10);
    }

    await user.save();

    return { user, loginEmail, defaultPassword };
};

const linkUserByEmail = async (student) => {
    if (!student.email && !student.rollNumber) {
        return student;
    }

    const identifier = student.rollNumber || student.email;
    const user = await User.findOne({
        $or: [
            { email: student.email ? student.email.toLowerCase() : null },
            { rollNumber: identifier }
        ]
    }).select("_id rollNumber email");

    if (user) {
        student.userId = user._id;
        student.email = student.email || user.email;
    }

    return student;
};

exports.createStudent = async(req,res)=>{

    try {

        const email = String(req.body.email || "").trim().toLowerCase();
        const name = String(req.body.name || "").trim();
        const rollNumber = String(req.body.rollNumber || "").trim() || await generateUniqueRollNumber();

        if (!name || !rollNumber || !req.body.course || !req.body.year) {
            return res.status(400).json({ message: "Name, roll number, course, and year are required" });
        }

        const duplicateConditions = [
            { rollNumber },
            ...(email ? [{ email }] : [])
        ];
        const existingStudent = await Student.findOne({ $or: duplicateConditions });
        if (existingStudent) {
            return res.status(409).json({ message: "A student with this email or roll number already exists" });
        }

        const payload = await linkUserByEmail(withPendingFees({
            ...req.body,
            name,
            email,
            rollNumber,
            department: String(req.body.department || req.body.course).trim(),
            semester: Number(req.body.semester || req.body.year),
            section: String(req.body.section || "A").trim().toUpperCase(),
            phone: String(req.body.phone || "").trim()
        }));
        const { user, loginEmail, defaultPassword } = await ensureStudentLoginAccount(payload);
        const student = await Student.create({
            ...payload,
            userId: user._id,
            studentId: Student.generateStudentId(),
            email: payload.email || loginEmail
        });

        const totalFees = Math.max(0, Number(payload.feesTotal) || 0);
        const paidFees = Math.min(Math.max(0, Number(payload.feesPaid) || 0), totalFees);

        if (totalFees > 0) {
            const fee = new Fee({
                studentId: student._id,
                totalFees,
                paidFees,
                dueDate: payload.dueDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
                assignedBy: req.user?.id
            });
            fee.recalculate();
            await fee.save();
        }

        user.studentId = student._id;
        user.rollNumber = user.rollNumber || student.rollNumber;
        await user.save();
        await syncStudentToAllocations(student);

        res.status(201).json({
            ...student.toObject(),
            loginAccount: {
                email: user.email,
                defaultPassword,
                mustChangePassword: true
            }
        });

    } catch (error) {

        res.status(500).json({
            message:error.message
        });

    }

};
exports.bulkCreateStudents = async(req,res)=>{

    try {

        const students = req.body;

        const formattedStudents = await Promise.all(students.map(async(student,index)=>({
            ...(await linkUserByEmail(withPendingFees(student))),
            studentId:`STU2026-${Date.now()+index}`
        })));

        const savedStudents = await Student.insertMany(formattedStudents);
        await Promise.all(savedStudents.map(syncStudentToAllocations));

        res.status(201).json(savedStudents);

    } catch (error) {

        res.status(500).json({
            message:error.message
        });

    }

};

exports.generateDemoStudents = async(req,res)=>{

    try {

        const result = await seedDemoStudents();

        res.status(201).json({
            message:"100 Demo Students Generated Successfully",
            createdCount:result.createdCount,
            updatedCount:result.updatedCount,
            matchedCount:result.matchedCount,
            totalCount:result.totalCount,
            students:result.students
        });

    } catch (error) {

        res.status(500).json({
            message:error.message
        });

    }

};

exports.getStudents = async(req,res)=>{

    try {

        const {
            name,
            email,
            rollNumber,
            course
        } = req.query;

        let query = await studentRecordFilter(req);

        if(name){
            query.name = {
                $regex:name,
                $options:"i"
            };
        }

        if(rollNumber){
            query.rollNumber = rollNumber;
        }

        if(email){
            query.email = email.toLowerCase();
        }

        if(course){
            query.course = course;
        }

        const students = await Student.find(query).sort({ rollNumber: 1 });

        res.json(students);

    } catch (error) {

        res.status(500).json({
            message:error.message
        });

    }

};

exports.getMyStudentProfile = async (req, res) => {
    try {
        const student = await resolveStudentForUser(req.user);

        if (!student) {
            return res.status(404).json({ message: "Student profile not found" });
        }

        res.json(student);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getSingleStudent = async(req,res)=>{

    const allowed = await userCanAccessStudent(req.user, req.params.id);

    if(!allowed){
        return res.status(403).json({
            message:"You can only view your own student profile"
        });
    }

    const student = await Student.findById(req.params.id);

    res.json(student);
};

exports.updateStudent = async(req,res)=>{

    if(!isAdminRole(req.user?.role)){
        const allowed = await userCanAccessStudent(req.user, req.params.id);

        if(!allowed){
            return res.status(403).json({
                message:"You can only update your own profile"
            });
        }

        const blockedFields = ["feesTotal","feesPaid","pendingFees","course","year","rollNumber","studentId","gender","status","isOnline"];
        blockedFields.forEach((field) => delete req.body[field]);
    }

    const existingStudent = await Student.findById(req.params.id);

    if(!existingStudent){
        return res.status(404).json({
            message:"Student not found"
        });
    }

    const updateData = await linkUserByEmail(withPendingFees({
        feesTotal:existingStudent.feesTotal,
        feesPaid:existingStudent.feesPaid,
        ...req.body
    }));
    updateData.userId = existingStudent.userId || updateData.userId;

    const student = await Student.findByIdAndUpdate(
        req.params.id,
        updateData,
        {returnDocument: "after"}
    );

    if (student?.userId) {
        await User.findByIdAndUpdate(student.userId, {
            name: student.name,
            email: student.email,
            rollNumber: student.rollNumber,
            status: student.status,
            studentId: student._id
        });
    }
    await syncStudentToAllocations(student);

    res.json(student);
};

exports.deleteStudent = async(req,res)=>{

    if(!isAdminRole(req.user?.role)){
        return res.status(403).json({
            message:"Only admin can delete students"
        });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
        return res.status(404).json({ message: "Student not found" });
    }

    student.status = "inactive";
    await student.save();
    await syncStudentToAllocations(student);

    await User.updateOne({ studentId: student._id }, { status: "inactive" });

    res.json({
        message:"Student deactivated; linked academic and payment history was retained"
    });

};
