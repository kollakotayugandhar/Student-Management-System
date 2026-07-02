require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Student = require('../models/Student');

const dataFile = path.join(__dirname, 'student_seed_data.json');

const loadSeedData = () => {
  const raw = fs.readFileSync(dataFile, 'utf8');
  return JSON.parse(raw);
};

const normalizeStudent = (student, index) => {
  const rollNumber = student.rollNumber || `SMS${String(index + 1).padStart(3, '0')}`;
  const name = student.fullName || student.name || `Student ${rollNumber}`;
  const course = student.course || student.branch || 'B.Tech';
  const year = student.year || student.semester ? Math.ceil(student.semester / 2) : 1;
  const address = student.address && typeof student.address === 'object'
    ? [
        student.address.houseNo,
        student.address.street,
        student.address.city,
        student.address.state,
        student.address.pincode
      ].filter(Boolean).join(', ')
    : student.address || 'Unknown';

  const totalFees = student.feesTotal || student.fees?.total || 0;
  const paidFees = student.feesPaid || student.fees?.paid || 0;
  const pendingFees = student.pendingFees || Math.max(0, totalFees - paidFees);

  return {
    studentId: student.studentId || `SEED-${rollNumber}`,
    name,
    gender: student.gender || 'Male',
    rollNumber,
    email: student.email || `${name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.+|\.+$/g, '')}.${rollNumber.toLowerCase()}@college.edu`,
    course,
    year,
    phone: student.phone || `9${String(780000000 + index).padStart(9, '0')}`,
    photo: student.photo || '/student-photos/default.jpg',
    address,
    feesTotal: totalFees,
    feesPaid: paidFees,
    pendingFees,
    status: 'active'
  };
};

const importStudents = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 20000 });

  const students = loadSeedData();
  const normalized = students.map(normalizeStudent);

  const operations = normalized.map((student) => ({
    updateOne: {
      filter: { rollNumber: student.rollNumber },
      update: { $set: student },
      upsert: true
    }
  }));

  const result = await Student.bulkWrite(operations, { ordered: true });
  const saved = await Student.find({ rollNumber: { $in: normalized.map((s) => s.rollNumber) } }).sort({ rollNumber: 1 });

  console.log(`Imported ${saved.length} students.`);
  console.log(JSON.stringify({
    inserted: result.upsertedCount || 0,
    matched: result.matchedCount || 0,
    modified: result.modifiedCount || 0
  }, null, 2));
};

importStudents().catch((err) => {
  console.error(err);
  process.exit(1);
}).finally(() => {
  mongoose.disconnect();
});
