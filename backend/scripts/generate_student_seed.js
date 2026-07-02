const fs = require('fs');
const path = require('path');

const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const choice = (arr) => arr[random(0, arr.length - 1)];

const maleFirst = [
  'Aarav','Aditya','Arjun','Dhruv','Ishaan','Kunal','Rohan','Siddharth','Vihaan','Yash',
  'Rahul','Ankit','Neeraj','Vikram','Akshay','Samar','Nikhil','Dev','Rajat','Karan',
  'Aman','Harsh','Pranav','Rishabh','Ayaan','Manish','Suraj','Rohit','Mayank','Aayush',
  'Vivek','Lokesh','Amit','Sahil','Sameer','Tanmay','Ritesh','Kartik','Akhil','Jayesh',
  'Sachin','Arnav','Kabir','Neil','Jay','Amitabh','Ajay','Madan','Shivam'
];
const femaleFirst = [
  'Aanya','Ananya','Aditi','Diya','Isha','Kavya','Maya','Pooja','Riya','Sneha',
  'Sanya','Nisha','Priya','Shreya','Anika','Meera','Tanvi','Ritika','Pallavi','Sakshi',
  'Aarti','Shruti','Bhavya','Divya','Ira','Kajol','Komal','Nikita','Richa','Simran',
  'Trisha','Urmila','Varsha','Yamini','Zara','Nandini','Charu','Anjali','Kirti','Swati',
  'Paridhi','Pragya','Naina','Ruchika','Neha','Gauri','Chitra','Esha','Minal'
];
const surnames = [
  'Sharma','Verma','Patel','Reddy','Singh','Kumar','Gupta','Mehta','Iyer','Khan',
  'Nair','Joshi','Das','Chowdhury','Mishra','Jain','Kapoor','Agarwal','Shah','Rao',
  'Saxena','Bhat','Ibrahim','Menon','Pandey','Nanda','Bhatt','Chauhan','Bhattacharya','Thakur',
  'Yadav','Chandra','Rathore','Garg','Prasad','Solanki','Tiwari','Mahajan','Nambiar','Sethi',
  'Raj','Chaturvedi','Ghosh','Srivastava','Patnaik','Dalal','Nath'
];
const streets = [
  'MG Road','Park Street','Brookfield','Nehru Marg','GT Road','Crystal Avenue','Lotus Lane','Hill View Road',
  'Royal Street','Gardenia Path','Sunrise Boulevard','Elite Street','Vijay Nagar','Green Avenue','Saraswati Lane',
  'Rajarshi Road','Lake View Road','Vinayak Path','Shivaji Marg','Rajpur Road','Civic Centre','Palace Road',
  'Freedom Street','Colonel Rajendra Road','Haridwar Road','Tulsi Marg','Kasturba Road','Sadashiv Peth Road','Pearl Road',
  'Gandhi Road','Anand Vihar Road'
];
const areas = [
  'Sector 12','Sector 7','Sector 9','Sector 20','Sector 24','Sector 18','Sector 34','Sector 55',
  'New Town','Shastri Nagar','Rajendra Nagar','Indira Colony','Vasant Kunj','Sahakar Nagar','Laxmi Nagar',
  'Sunder Nagar','Hemkund Colony','Hariniwas Colony','Model Town','Patel Nagar','Anand Vihar','Mohan Garden',
  'Ashok Vihar','BBD Colony','Kamal Vihar','Pragati Enclave'
];
const towns = [
  'Aligarh','Bengaluru','Chennai','Delhi','Faridabad','Ghaziabad','Hyderabad','Indore','Jaipur','Kanpur',
  'Lucknow','Mumbai','Nagpur','Patna','Pune','Raipur','Surat','Vadodara','Varanasi','Visakhapatnam',
  'Ahmedabad','Bhopal','Chandigarh','Dehradun','Gurugram','Kochi','Kolkata','Mysore','Noida','Ongole'
];
const districts = [
  'Bangalore Urban','Chennai','Mumbai Suburban','Hyderabad','Pune','Patna','Noida','Gurgaon','Vadodara','Jaipur',
  'Lucknow','Kanpur Nagar','Surat','Nagpur','Visakhapatnam','Coimbatore','Thiruvananthapuram','Kolkata','Ahmedabad','Dehradun',
  'Indore','Bhopal','Raipur','Mysore','Mangalore','Ludhiana','Jalandhar','Agra','Varanasi','Gwalior'
];
const states = [
  'Andhra Pradesh','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka',
  'Kerala','Madhya Pradesh','Maharashtra','Odisha','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh','Uttarakhand','West Bengal'
];
const branches = [
  'MCA','MBA','B.Tech CSE','B.Tech AI & ML','B.Tech Data Science','B.Tech Cyber Security',
  'B.Tech ECE','B.Tech EEE','B.Tech Mechanical','B.Tech Civil','B.Tech IT','BCA','BBA'
];
const years = ['1st Year','2nd Year','3rd Year','4th Year'];
const sections = ['A','B','C','D'];
const bloodGroups = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];
const statuses = ['Active','Graduated','Suspended'];
const hostel = ['Hosteller','Day Scholar'];
const placementStatuses = ['Eligible','Applied','Selected','Not Eligible'];
const scholarship = ['Yes','No'];
const assignmentStatuses = ['Submitted','Pending'];
const subjectsByBranch = {
  'MCA':['Data Structures','Software Engineering','Database Systems','Computer Networks','AI Fundamentals','Web Technologies'],
  'MBA':['Marketing Management','Finance Management','Human Resource','Operations','Business Analytics','Strategic Management'],
  'B.Tech CSE':['Algorithms','Operating Systems','Database','Computer Networks','AI','Software Engineering'],
  'B.Tech AI & ML':['Machine Learning','Deep Learning','Data Mining','Neural Networks','Probability','Python Programming'],
  'B.Tech Data Science':['Statistics','Data Visualization','Python','Big Data','SQL','Machine Learning'],
  'B.Tech Cyber Security':['Ethical Hacking','Network Security','Cryptography','Cyber Laws','Operating Systems','Risk Management'],
  'B.Tech ECE':['Circuits','Signals','Digital Logic','Microprocessors','Communication Systems','Electromagnetics'],
  'B.Tech EEE':['Electrical Machines','Power Systems','Control Systems','Circuit Theory','Electronics','Renewable Energy'],
  'B.Tech Mechanical':['Thermodynamics','Fluid Mechanics','Strength of Materials','Manufacturing','Machine Design','CAD'],
  'B.Tech Civil':['Structural Analysis','Concrete Technology','Surveying','Transportation','Geotechnical','Hydrology'],
  'B.Tech IT':['Database','Web Development','Data Structures','Networks','Cyber Security','Cloud Computing'],
  'BCA':['Programming','Database','Computer Fundamentals','Web Design','Software Engineering','OS'],
  'BBA':['Business Economics','Marketing','Accounting','Business Law','Organizational Behaviour','Business Communication']
};
const mentorNames = [
  'Dr. Rajesh Sharma','Prof. Anjali Iyer','Dr. Suman Reddy','Prof. Vikram Patel','Dr. Meera Joshi',
  'Prof. Akash Gupta','Dr. Priya Nair','Prof. Neeraj Singh','Dr. Kiran Desai','Prof. Shweta Kapoor'
];
const routes = ['Route 1','Route 2','Route 3','Route 4','Route 5','Route 6','Route 7','Route 8'];

const count = 5000;
const rollPrefix = '25A51F';
const phoneStart = 9000000000;
const emailDomain = 'studentcollege.edu';

const makeRoll = (idx) => `${rollPrefix}${String(idx).padStart(4, '0')}`;

const usedEmails = new Set();
const usedPhones = new Set();
const usedAadhaars = new Set();

const records = [];
for (let i = 1; i <= count; i += 1) {
  const gender = Math.random() < 0.55 ? 'Male' : 'Female';
  const firstName = gender === 'Male' ? choice(maleFirst) : choice(femaleFirst);
  const lastName = choice(surnames);
  const fullName = `${firstName} ${lastName}`;

  let emailBase = `${firstName}.${lastName}${i}`.replace(/\s+/g, '').toLowerCase();
  let email = `${emailBase}@${emailDomain}`;
  if (usedEmails.has(email)) {
    email = `${emailBase}${random(10, 999)}@${emailDomain}`;
  }
  usedEmails.add(email);

  let phone = String(phoneStart + i - 1);
  while (usedPhones.has(phone)) {
    phone = String(Number(phone) + 1);
  }
  usedPhones.add(phone);

  let aadhaar = Array.from({ length: 12 }, () => String(random(0, 9))).join('');
  while (usedAadhaars.has(aadhaar) || aadhaar.startsWith('0')) {
    aadhaar = Array.from({ length: 12 }, () => String(random(0, 9))).join('');
  }
  usedAadhaars.add(aadhaar);

  const branch = choice(branches);
  const year = choice(years);
  const section = choice(sections);
  const semester = { '1st Year': 1, '2nd Year': 2, '3rd Year': 3, '4th Year': 4 }[year];
  const dobYear = random(1999, 2007);
  const dobMonth = random(1, 12);
  const dobDay = random(1, 28);
  const dob = `${dobYear}-${String(dobMonth).padStart(2, '0')}-${String(dobDay).padStart(2, '0')}`;

  const fatherName = `${choice(maleFirst)} ${choice(surnames)}`;
  const motherName = `${choice(femaleFirst)} ${choice(surnames)}`;
  let parentPhone = String(phoneStart + count + i);
  while (usedPhones.has(parentPhone)) {
    parentPhone = String(Number(parentPhone) + 1);
  }
  usedPhones.add(parentPhone);

  const address = {
    houseNumber: String(random(1, 220)),
    streetName: choice(streets),
    area: choice(areas),
    town: choice(towns),
    mandal: `${choice(areas)} Mandal`,
    district: choice(districts),
    state: choice(states),
    pincode: Array.from({ length: 6 }, () => String(random(0, 9))).join('')
  };

  const totalFees = random(25000, 120000);
  const paidFees = random(0, totalFees);
  const pendingFees = totalFees - paidFees;
  const feeStatus = pendingFees === 0 ? 'Paid' : (paidFees > 0 ? 'Partial' : 'Pending');

  const totalClasses = random(120, 220);
  const attendedClasses = random(Math.floor(totalClasses * 0.5), totalClasses);
  const attendancePercentage = Number(((attendedClasses / totalClasses) * 100).toFixed(2));
  const attendanceWarning = attendancePercentage < 70;

  const possibleSubjects = subjectsByBranch[branch] || ['English', 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'];
  const numSubjects = random(5, Math.min(8, possibleSubjects.length));
  const shuffledSubjects = [...possibleSubjects].sort(() => Math.random() - 0.5).slice(0, numSubjects);

  const subjectMarks = [];
  let totalPoints = 0;
  shuffledSubjects.forEach((subject) => {
    const marks = random(40, 100);
    let grade;
    let points;
    if (marks >= 90) { grade = 'A+'; points = 10; }
    else if (marks >= 80) { grade = 'A'; points = 9; }
    else if (marks >= 70) { grade = 'B+'; points = 8; }
    else if (marks >= 60) { grade = 'B'; points = 7; }
    else if (marks >= 50) { grade = 'C'; points = 6; }
    else { grade = 'Fail'; points = 0; }
    totalPoints += points;
    subjectMarks.push({ subject, marks, grade });
  });

  const gpa = Number((totalPoints / numSubjects).toFixed(2));
  const cgpa = Number(Math.max(0, gpa - Math.random() * 0.5).toFixed(2));

  const notifications = Array.from({ length: random(3, 10) }, (_, idx) => ({
    title: `Notification ${idx + 1} for ${firstName}`,
    message: choice([
      'Assignment deadline approaching.','Fee payment reminder.','Exam schedule published.',
      'Library book due soon.','Workshop registration open.','Mentor meeting scheduled.',
      'Internship application reminder.'
    ]),
    date: `2026-${String(random(1, 12)).padStart(2, '0')}-${String(random(1, 28)).padStart(2, '0')}`
  }));

  records.push({
    rollNumber: makeRoll(i),
    fullName,
    gender,
    email,
    password: 'Student@123',
    phone,
    branch,
    year,
    semester,
    section,
    address,
    fatherName,
    motherName,
    parentPhone,
    aadhaar,
    dateOfBirth: dob,
    profilePhoto: gender === 'Male'
      ? `https://source.unsplash.com/featured/200x200/?portrait,male&sig=${i}`
      : `https://source.unsplash.com/featured/200x200/?portrait,female&sig=${i}`,
    totalFees,
    paidFees,
    pendingFees,
    feeStatus,
    totalClasses,
    attendedClasses,
    attendancePercentage,
    attendanceWarning,
    results: {
      subjects: subjectMarks,
      gpa,
      cgpa
    },
    status: choice(statuses),
    hostelStatus: choice(hostel),
    bloodGroup: choice(bloodGroups),
    profileCompletion: random(50, 100),
    mentorFaculty: choice(mentorNames),
    notifications,
    assignmentStatus: choice(assignmentStatuses),
    placementStatus: choice(placementStatuses),
    scholarship: choice(scholarship),
    library: {
      issuedBooks: random(0, 5),
      dueDate: `2026-${String(random(1, 12)).padStart(2, '0')}-${String(random(1, 28)).padStart(2, '0')}`,
      fineAmount: Number((Math.random() * 500).toFixed(2))
    },
    busTransport: {
      busNumber: `BUS-${String(random(1, 99)).padStart(2, '0')}`,
      route: choice(routes)
    }
  });
}

const outputPath = path.resolve(__dirname, 'student_seed_data.json');
fs.writeFileSync(outputPath, JSON.stringify(records, null, 2), 'utf-8');
console.log(`Successfully wrote ${records.length} records to ${outputPath}`);
