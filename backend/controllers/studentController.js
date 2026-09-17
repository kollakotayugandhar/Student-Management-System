const bcrypt = require("bcryptjs");
const Student = require("../models/Student");
const Fee = require("../models/Fee");
const User = require("../models/User");
const { seedDemoStudents } = require("../services/demoStudentSeeder");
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
    });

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

    if (!user.rollNumber) {
        user.rollNumber = rollNumber;
    }

    if (!user.email) {
        user.email = loginEmail;
    }

    if (user.role !== "student") {
        user.role = "student";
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

        const count = await Student.countDocuments();

        const payload = await linkUserByEmail(withPendingFees(req.body));
        const { user, loginEmail, defaultPassword } = await ensureStudentLoginAccount(payload);
        const student = await Student.create({
            ...payload,
            userId: user._id,
            studentId:`STU2026-${count+1}`,
            email: payload.email || loginEmail,
            password: "Student@123",
            userId: user._id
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

    const student = await Student.findByIdAndUpdate(
        req.params.id,
        updateData,
        {new:true}
    );

    res.json(student);
};

exports.deleteStudent = async(req,res)=>{

    if(!isAdminRole(req.user?.role)){
        return res.status(403).json({
            message:"Only admin can delete students"
        });
    }

    await Student.findByIdAndDelete(req.params.id);

    res.json({
        message:"Student Deleted"
    });

};
