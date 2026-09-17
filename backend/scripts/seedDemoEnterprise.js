require("dotenv").config();
const mongoose = require("mongoose");
const PlacementDrive = require("../models/PlacementDrive");
const EventRecord = require("../models/EventRecord");
const AlumniProfile = require("../models/AlumniProfile");
const HrEmployee = require("../models/HrEmployee");

const placements = [
    ["TCS", "Graduate Software Engineer", "2026-10-12", "B.Tech / MCA, 60%+", 18],
    ["Infosys", "Systems Engineer", "2026-11-05", "All CS and IT branches", 12],
    ["Wipro", "Project Engineer", "2027-01-18", "No active backlogs", 9],
    ["Tech Mahindra", "Associate Developer", "2027-02-22", "Java or Python skills", 7]
];

const events = [
    ["Annual College Tech Fest 2026", "conference", "2026-12-10", "Main Auditorium", 420],
    ["Annual Sports Meet 2027", "event", "2027-01-20", "College Ground", 650],
    ["Cultural Festival - Utsav", "event", "2027-02-14", "Open Air Theatre", 500],
    ["AI and Cloud Computing Workshop", "workshop", "2026-11-18", "Seminar Hall", 180],
    ["Annual Alumni Meet 2027", "event", "2027-03-06", "Convention Centre", 300]
];

const alumni = [
    ["Rohan Mehta", "rohan.mehta.alumni@college.local", 2020, "Computer Science", "Google", "Software Engineer"],
    ["Sneha Rao", "sneha.rao.alumni@college.local", 2021, "Information Technology", "Microsoft", "Cloud Engineer"],
    ["Aditya Kumar", "aditya.kumar.alumni@college.local", 2019, "Electronics", "ISRO", "Systems Engineer"],
    ["Divya Nair", "divya.nair.alumni@college.local", 2022, "Mechanical", "Tata Motors", "Design Engineer"],
    ["Vivek Shah", "vivek.shah.alumni@college.local", 2018, "Civil", "L&T Construction", "Project Manager"]
];

const employees = [
    ["Anil Kumar", "Dean of Academics", "Administration", "2016-06-01", 12],
    ["Madhavi Rao", "Training and Placement Officer", "Career Services", "2018-07-15", 10],
    ["Sanjay Patel", "Accounts Manager", "Finance", "2019-04-10", 8],
    ["Lakshmi Iyer", "Library Coordinator", "Library", "2020-01-20", 7],
    ["Naveen Reddy", "Transport Coordinator", "Transport", "2021-08-02", 5]
];

const run = async () => {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required");
    await mongoose.connect(process.env.MONGO_URI);

    for (const [companyName, role, driveDate, eligibility, selectedStudents] of placements) {
        await PlacementDrive.findOneAndUpdate({ companyName, role }, { $set: { companyName, role, driveDate, eligibility, selectedStudents, status: "scheduled" } }, { upsert: true, returnDocument: "after" });
    }
    for (const [title, type, eventDate, venue, registrations] of events) {
        await EventRecord.findOneAndUpdate({ title }, { $set: { title, type, eventDate, venue, registrations, description: `Annual campus programme: ${title}`, status: "upcoming" } }, { upsert: true, returnDocument: "after" });
    }
    for (const [name, email, graduationYear, department, currentCompany, designation] of alumni) {
        await AlumniProfile.findOneAndUpdate({ email }, { $set: { name, email, graduationYear, department, currentCompany, designation, status: "active" } }, { upsert: true, returnDocument: "after" });
    }
    for (const [employeeName, designation, department, joiningDate, experienceYears] of employees) {
        await HrEmployee.findOneAndUpdate({ employeeName, department }, { $set: { employeeName, designation, department, joiningDate, experienceYears, status: "active" } }, { upsert: true, returnDocument: "after" });
    }

    console.log("Demo enterprise data ready: placements, annual events, alumni, and HR employees.");
};

run().catch((error) => {
    console.error("Demo enterprise seed failed:", error.message);
    process.exitCode = 1;
}).finally(async () => {
    await mongoose.disconnect();
});
