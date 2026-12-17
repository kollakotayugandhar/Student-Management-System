const test = require("node:test");
const assert = require("node:assert/strict");
const Attendance = require("../models/Attendance");
const SubjectAllocation = require("../models/SubjectAllocation");
const { getAttendance } = require("../controllers/attendanceController");

test("faculty cannot query attendance for an unassigned student", async (t) => {
    const originalAllocationFind = SubjectAllocation.find;
    const originalAttendanceFind = Attendance.find;
    let attendanceRead = false;

    t.after(() => {
        SubjectAllocation.find = originalAllocationFind;
        Attendance.find = originalAttendanceFind;
    });

    SubjectAllocation.find = () => ({
        lean: async () => [{
            faculty: "faculty-1",
            assignedStudents: ["student-1"],
            status: "active"
        }]
    });
    Attendance.find = () => {
        attendanceRead = true;
        throw new Error("Unassigned attendance must not be queried");
    };

    const res = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    await getAttendance({
        user: { role: "faculty", facultyId: "faculty-1" },
        query: { studentId: "student-2" }
    }, res);

    assert.equal(res.statusCode, 403);
    assert.equal(attendanceRead, false);
});
