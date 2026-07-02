const Student = require("../models/Student");

const maleNames = [
    "Aarav Reddy",
    "Aditya Varma",
    "Arjun Naidu",
    "Sai Kiran",
    "Rohit Kumar",
    "Vikram Chowdary",
    "Karthik Rao",
    "Nikhil Raju",
    "Sandeep Kumar",
    "Harsha Vardhan",
    "Rahul Teja",
    "Manoj Kumar",
    "Praneeth Reddy",
    "Vamsi Krishna",
    "Charan Sai",
    "Dinesh Babu",
    "Ganesh Kumar",
    "Kiran Chandra",
    "Lokesh Naidu",
    "Madhav Reddy",
    "Naveen Kumar",
    "Pavan Sai",
    "Rakesh Varma",
    "Srinivas Rao",
    "Tarun Kumar",
    "Uday Kiran",
    "Vijay Prakash",
    "Yashwanth Reddy",
    "Abhinav Rao",
    "Bharath Kumar",
    "Chaitanya Varma",
    "Deepak Raju",
    "Eswar Naidu",
    "Gopi Krishna",
    "Hemanth Kumar",
    "Jagan Mohan",
    "Koushik Reddy",
    "Lalith Kumar",
    "Mahesh Babu",
    "Nandan Rao",
    "Omkar Sai",
    "Prasad Reddy",
    "Rajesh Kumar",
    "Surya Teja",
    "Teja Varma",
    "Venu Gopal",
    "William Raj",
    "Yogesh Kumar",
    "Zakir Hussain",
    "Raviteja Naidu"
];

const femaleNames = [
    "Aadhya Reddy",
    "Ananya Rao",
    "Bhavya Sree",
    "Chandana Devi",
    "Deepika Naidu",
    "Eesha Varma",
    "Gayathri Raju",
    "Harini Priya",
    "Ishitha Reddy",
    "Jyothi Lakshmi",
    "Kavya Sree",
    "Lasya Priya",
    "Meghana Rao",
    "Nandini Devi",
    "Pooja Rani",
    "Ramya Krishna",
    "Sai Keerthi",
    "Sahithi Reddy",
    "Sneha Kumari",
    "Tejaswini Rao",
    "Uma Maheswari",
    "Vaishnavi Reddy",
    "Yamini Priya",
    "Anusha Naidu",
    "Bindu Madhavi",
    "Divya Sree",
    "Geetha Rani",
    "Hima Bindu",
    "Indu Priya",
    "Jahnavi Reddy",
    "Keerthana Rao",
    "Lavanya Devi",
    "Mounika Sree",
    "Navya Lakshmi",
    "Pallavi Rani",
    "Reshma Begum",
    "Sirisha Kumari",
    "Swathi Priya",
    "Tanvi Reddy",
    "Usha Rani",
    "Varsha Sree",
    "Yamini Rao",
    "Alekhya Devi",
    "Bhargavi Reddy",
    "Charitha Naidu",
    "Dhanalakshmi Rao",
    "Eshwari Priya",
    "Fathima Begum",
    "Greeshma Rani",
    "Hemalatha Devi"
];

const courses = ["B.Tech", "BCA", "B.Sc", "BBA", "MCA", "MBA", "BA"];
const years = [1, 2, 3, 4];
const towns = [
    { village: "Palasa", mandal: "Palasa", district: "Srikakulam", pincode: "532221" },
    { village: "Tekkali", mandal: "Tekkali", district: "Srikakulam", pincode: "532201" },
    { village: "Srikakulam", mandal: "Srikakulam", district: "Srikakulam", pincode: "532001" },
    { village: "MVP Colony", mandal: "Visakhapatnam Urban", district: "Visakhapatnam", pincode: "530017" },
    { village: "Benz Circle", mandal: "Vijayawada Urban", district: "NTR", pincode: "520010" },
    { village: "Brodipet", mandal: "Guntur", district: "Guntur", pincode: "522002" },
    { village: "Danavaipeta", mandal: "Rajahmundry Urban", district: "East Godavari", pincode: "533103" },
    { village: "Tiruchanur", mandal: "Tirupati Rural", district: "Tirupati", pincode: "517503" },
    { village: "Bhanugudi", mandal: "Kakinada Urban", district: "Kakinada", pincode: "533003" },
    { village: "Dargamitta", mandal: "Nellore", district: "Nellore", pincode: "524003" }
];
const streets = [
    "Gandhi Nagar 2nd Lane",
    "Nehru Street",
    "Teachers Colony Road",
    "RTC Complex Road",
    "College Road",
    "Bank Colony Main Road",
    "Temple Street",
    "Market Road",
    "Sai Nagar 3rd Cross",
    "Railway Station Road"
];
const feeByCourse = {
    "B.Tech": 220000,
    BCA: 125000,
    "B.Sc": 95000,
    BBA: 140000,
    MCA: 160000,
    MBA: 190000,
    BA: 75000
};

const padRoll = (index) => `SMS${String(index).padStart(3, "0")}`;

const toEmail = (name, rollNumber) =>
    `${name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.+|\.+$/g, "")}.${rollNumber.toLowerCase()}@college.edu`;

const getAddress = (index) => {
    const town = towns[index % towns.length];
    const street = streets[index % streets.length];
    const block = 10 + index;
    const door = `${block}-${(index % 8) + 1}-${100 + index}`;

    return [
        `House No: ${door}`,
        `Street: ${street}`,
        `Village: ${town.village}`,
        `Mandal: ${town.mandal}`,
        `District: ${town.district}`,
        "State: Andhra Pradesh",
        `Pincode: ${town.pincode}`
    ].join(", ");
};

const getFeePaid = (totalFees, index) => {
    const ratio = [0, 0.25, 0.5, 0.75, 1][index % 5];
    return Math.round((totalFees * ratio) / 1000) * 1000;
};

const buildStudent = (name, gender, index, genderIndex) => {
    const rollNumber = padRoll(index + 1);
    const course = courses[index % courses.length];
    const totalFees = feeByCourse[course];
    const paidFees = getFeePaid(totalFees, index);
    const pendingFees = Math.max(0, totalFees - paidFees);

    return {
        studentId: `DEMO-${rollNumber}`,
        name,
        gender,
        rollNumber,
        email: toEmail(name, rollNumber),
        course,
        year: years[index % years.length],
        phone: `9${String(780000000 + index).padStart(9, "0")}`,
        photo: `/student-photos/${gender === "Male" ? "male" : "female"}${genderIndex + 1}.jpg`,
        address: getAddress(index),
        feesTotal: totalFees,
        feesPaid: paidFees,
        pendingFees
    };
};

const generateDemoStudents = () => [
    ...maleNames.map((name, index) => buildStudent(name, "Male", index, index)),
    ...femaleNames.map((name, index) => buildStudent(name, "Female", index + maleNames.length, index))
];

const seedDemoStudents = async () => {
    const students = generateDemoStudents();
    const operations = students.map((student) => ({
        updateOne: {
            filter: { rollNumber: student.rollNumber },
            update: { $set: student },
            upsert: true
        }
    }));

    const result = await Student.bulkWrite(operations, { ordered: true });
    const savedStudents = await Student.find({
        rollNumber: { $in: students.map((student) => student.rollNumber) }
    }).sort({ rollNumber: 1 });

    return {
        students: savedStudents,
        createdCount: result.upsertedCount || 0,
        updatedCount: result.modifiedCount || 0,
        matchedCount: result.matchedCount || 0,
        totalCount: savedStudents.length
    };
};

module.exports = {
    generateDemoStudents,
    seedDemoStudents
};
