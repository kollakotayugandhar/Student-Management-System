require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Faculty = require("../models/Faculty");
const User = require("../models/User");
const Subject = require("../models/Subject");
const SubjectAllocation = require("../models/SubjectAllocation");

const demoFaculty = [
    { employeeId: "FAC-DEMO-001", name: "Anita Sharma", email: "anita.sharma.demo@college.local", department: "Computer Science", subject: "Java" },
    { employeeId: "FAC-DEMO-002", name: "Rahul Verma", email: "rahul.verma.demo@college.local", department: "Information Technology", subject: "Python" },
    { employeeId: "FAC-DEMO-003", name: "Meera Reddy", email: "meera.reddy.demo@college.local", department: "Electronics", subject: "Computer Networks" },
    { employeeId: "FAC-DEMO-004", name: "Arjun Patel", email: "arjun.patel.demo@college.local", department: "Mechanical", subject: "Software Engineering" },
    { employeeId: "FAC-DEMO-005", name: "Kavya Nair", email: "kavya.nair.demo@college.local", department: "Civil", subject: "Operating System" },
    { employeeId: "FAC-DEMO-006", name: "Vikram Singh", email: "vikram.singh.demo@college.local", department: "Electrical", subject: "Artificial Intelligence" },
    { employeeId: "FAC-DEMO-007", name: "Neha Kapoor", email: "neha.kapoor.demo@college.local", department: "Computer Science", subject: "Python" },
    { employeeId: "FAC-DEMO-008", name: "Suresh Kumar", email: "suresh.kumar.demo@college.local", department: "Computer Science", subject: "Data Structures" },
    { employeeId: "FAC-DEMO-009", name: "Priya Menon", email: "priya.menon.demo@college.local", department: "Information Technology", subject: "HTML" },
    { employeeId: "FAC-DEMO-010", name: "Amit Joshi", email: "amit.joshi.demo@college.local", department: "Information Technology", subject: "Database Management Systems" },
    { employeeId: "FAC-DEMO-011", name: "Swati Rao", email: "swati.rao.demo@college.local", department: "Electronics", subject: "Embedded Systems" },
    { employeeId: "FAC-DEMO-012", name: "Manoj Das", email: "manoj.das.demo@college.local", department: "Electronics", subject: "Digital Electronics" },
    { employeeId: "FAC-DEMO-013", name: "Pooja Shah", email: "pooja.shah.demo@college.local", department: "Mechanical", subject: "Thermodynamics" },
    { employeeId: "FAC-DEMO-014", name: "Ravi Iyer", email: "ravi.iyer.demo@college.local", department: "Mechanical", subject: "CAD/CAM" },
    { employeeId: "FAC-DEMO-015", name: "Deepa Thomas", email: "deepa.thomas.demo@college.local", department: "Civil", subject: "Structural Analysis" },
    { employeeId: "FAC-DEMO-016", name: "Nikhil Gupta", email: "nikhil.gupta.demo@college.local", department: "Civil", subject: "Surveying" },
    { employeeId: "FAC-DEMO-017", name: "Asha Pillai", email: "asha.pillai.demo@college.local", department: "Electrical", subject: "Power Systems" },
    { employeeId: "FAC-DEMO-018", name: "Kiran Rao", email: "kiran.rao.demo@college.local", department: "Electrical", subject: "Control Systems" },
    { employeeId: "FAC-DEMO-019", name: "Farhan Ali", email: "farhan.ali.demo@college.local", department: "Computer Science", subject: "Web Development" },
    { employeeId: "FAC-DEMO-020", name: "Lakshmi Devi", email: "lakshmi.devi.demo@college.local", department: "Information Technology", subject: "Cyber Security" }
];

const run = async () => {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
    await mongoose.connect(process.env.MONGO_URI);
    const password = await bcrypt.hash("Faculty@123", 10);

    for (const item of demoFaculty) {
        const user = await User.findOneAndUpdate(
            { email: item.email },
            { $setOnInsert: { name: item.name, email: item.email, password, role: "faculty", status: "active" } },
            { upsert: true, returnDocument: "after" }
        );

        const faculty = await Faculty.findOneAndUpdate(
            { employeeId: item.employeeId },
            { $set: {
                userId: user._id, fullName: item.name, email: item.email, phone: "9000000000",
                gender: "Other", dateOfBirth: new Date("1990-01-01"), department: item.department,
                designation: "Assistant Professor", subject: item.subject, qualification: "M.Tech",
                experience: 5, joiningDate: new Date("2020-06-01"), facultyRole: "faculty", status: "active"
            } },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        );
        await User.updateOne({ _id: user._id }, { $set: { facultyId: faculty._id } });

        const subject = await Subject.findOneAndUpdate(
            { subjectCode: `DEMO-${item.employeeId}` },
            { $set: { subjectName: item.subject, credits: 3, department: item.department, semester: 1, category: "core", status: "active" } },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        );

        await SubjectAllocation.findOneAndUpdate(
            { faculty: faculty._id, subject: subject._id, academicYear: "2026-2027" },
            { $set: { department: item.department, semester: 1, section: "A", className: `${item.department} - Semester 1`, academicYear: "2026-2027", status: "active" } },
            { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
        );
    }

    console.log("Demo faculty ready. IDs: FAC-DEMO-001 through FAC-DEMO-020. Password: Faculty@123");
};

run().catch((error) => {
    console.error("Demo faculty seed failed:", error.message);
    process.exitCode = 1;
}).finally(async () => {
    await mongoose.disconnect();
});
