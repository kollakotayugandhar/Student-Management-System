const test = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET = "test-only-signing-secret-for-college-erp";
process.env.ADMIN_SECRET = "test-only-admin-registration-secret";

const { registerUser } = require("../controllers/userController");

const state = {
  users: [],
  students: [],
  faculties: []
};

const createMockDb = () => {
  const User = require("../models/User");
  const Student = require("../models/Student");
  const Faculty = require("../models/Faculty");
  const SubjectAllocation = require("../models/SubjectAllocation");

  SubjectAllocation.find = async () => [];
  SubjectAllocation.updateMany = async () => ({ matchedCount: 0, modifiedCount: 0 });

  User.findOne = async (query) => {
    const email = query?.email;
    const rollNumber = query?.rollNumber;
    return state.users.find((user) => (email && user.email === email) || (rollNumber && user.rollNumber === rollNumber)) || null;
  };

  User.create = async (data) => {
    const user = {
      ...data,
      _id: `user-${state.users.length + 1}`,
      save: async function save() {
        const index = state.users.findIndex((entry) => entry._id === this._id);
        if (index >= 0) state.users[index] = this;
        return this;
      }
    };
    state.users.push(user);
    return user;
  };

  Student.findOne = async (query) => {
    const rollNumber = query?.rollNumber;
    const email = query?.email;
    return state.students.find((student) => (rollNumber && student.rollNumber === rollNumber) || (email && student.email === email)) || null;
  };

  Student.create = async (data) => {
    const student = {
      ...data,
      _id: `student-${state.students.length + 1}`,
      save: async function save() {
        const index = state.students.findIndex((entry) => entry._id === this._id);
        if (index >= 0) state.students[index] = this;
        return this;
      }
    };
    state.students.push(student);
    return student;
  };

  Faculty.findOne = async (query) => {
    const email = query?.email;
    const employeeId = query?.employeeId;
    return state.faculties.find((faculty) => (email && faculty.email === email) || (employeeId && faculty.employeeId === employeeId)) || null;
  };

  Faculty.create = async (data) => {
    const faculty = {
      ...data,
      _id: `faculty-${state.faculties.length + 1}`,
      save: async function save() {
        const index = state.faculties.findIndex((entry) => entry._id === this._id);
        if (index >= 0) state.faculties[index] = this;
        return this;
      }
    };
    state.faculties.push(faculty);
    return faculty;
  };
};

test("student registration generates a unique non-null studentId before insert", async () => {
  createMockDb();

  const Student = require("../models/Student");
  const originalCreate = Student.create;

  Student.create = async (data) => {
    if (!data.studentId || String(data.studentId).trim() === "") {
      throw new Error("E11000 duplicate key error collection: test.students index: studentId_1 dup key: { studentId: null }");
    }
    return originalCreate.call(Student, data);
  };

  try {
    const req = { body: { role: "student", name: "Alice", email: "alice@example.com", password: "Secret123", rollNumber: "STU1001", phone: "9999999999", department: "CSE", course: "B.Tech", year: 2, semester: 3, section: "A" } };
    const res = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.body = data;
        return this;
      }
    };

    await registerUser(req, res);

    assert.equal(res.statusCode, 201);
    assert.ok(res.body.user.role === "student");
    assert.ok(state.students[0].studentId);
    assert.match(state.students[0].studentId, /^STU/);
  } finally {
    Student.create = originalCreate;
  }
});

test("student registration generates a roll number and links the account to the central profile", async () => {
  createMockDb();

  const req = { body: { role: "student", name: "Jordan Lee", email: "jordan@example.com", password: "Secret123", phone: "9999999998", department: "CSE", course: "B.Tech", year: 2, semester: 3, section: "B" } };
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  };

  await registerUser(req, res);

  assert.equal(res.statusCode, 201);
  assert.match(state.students.at(-1).rollNumber, /^ROLL-/);
  assert.equal(String(state.students.at(-1).userId), String(state.users.at(-1)._id));
  assert.equal(String(state.users.at(-1).studentId), String(state.students.at(-1)._id));
});

test("public registration permits students and secret-backed admins, but not faculty accounts", async () => {
  createMockDb();

  const makeRes = () => ({
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    }
  });

  const studentReq = { body: { role: "student", name: "Alice", email: "alice@example.com", password: "Secret123", rollNumber: "STU1001", phone: "9999999999", department: "CSE", course: "B.Tech", year: 2, semester: 3, section: "A" } };
  const facultyReq = { body: { role: "faculty", name: "Dr. Smith", email: "smith@example.com", password: "Secret123", phone: "8888888888", department: "CSE", facultyId: "FAC-1001", designation: "Assistant Professor" } };
  const adminReq = { body: { role: "admin", name: "Admin User", email: "admin@example.com", password: "Secret123", adminCode: process.env.ADMIN_SECRET, phone: "7777777777" } };

  const studentRes = makeRes();
  const facultyRes = makeRes();
  const adminRes = makeRes();

  await registerUser(studentReq, studentRes);
  const usersBeforeFacultySignup = state.users.length;
  await registerUser(facultyReq, facultyRes);
  assert.equal(state.users.length, usersBeforeFacultySignup);
  await registerUser(adminReq, adminRes);

  assert.equal(studentRes.statusCode, 201);
  assert.equal(studentRes.body.user.role, "student");
  assert.equal(state.students[0].rollNumber, "STU1001");

  assert.equal(facultyRes.statusCode, 400);
  assert.match(facultyRes.body.message, /created by an administrator/i);
  assert.equal(state.faculties.length, 0);

  assert.equal(adminRes.statusCode, 201);
  assert.equal(adminRes.body.user.role, "admin");
});
