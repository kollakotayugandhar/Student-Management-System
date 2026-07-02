const Student = require("../models/Student");
const User = require("../models/User");
const { seedDemoStudents } = require("../services/demoStudentSeeder");
const { studentRecordFilter, userCanAccessStudent } = require("../services/studentAccessService");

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

const linkUserByEmail = async (student) => {
    if (!student.email) {
        return student;
    }

    const user = await User.findOne({ email: student.email.toLowerCase(), role: "student" }).select("_id");

    if (user) {
        student.userId = user._id;
    }

    return student;
};

exports.createStudent = async(req,res)=>{

    try {

        const count = await Student.countDocuments();

        const payload = await linkUserByEmail(withPendingFees(req.body));

        const student = await Student.create({
            ...payload,
            studentId:`STU2026-${count+1}`
        });

        res.status(201).json(student);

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

    if(req.user?.role !== "admin"){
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

    if(req.user?.role !== "admin"){
        return res.status(403).json({
            message:"Only admin can delete students"
        });
    }

    await Student.findByIdAndDelete(req.params.id);

    res.json({
        message:"Student Deleted"
    });

};
