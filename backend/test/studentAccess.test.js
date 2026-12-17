const test = require("node:test");
const assert = require("node:assert/strict");
const Student = require("../models/Student");
const { userCanAccessStudent } = require("../services/studentAccessService");

test("student-specific access requires ownership unless the role is privileged", async (t) => {
    const originalFindById = Student.findById;
    t.after(() => {
        Student.findById = originalFindById;
    });

    Student.findById = () => ({
        select: async () => ({ userId: "user-1" })
    });

    assert.equal(await userCanAccessStudent({ id: "user-1", role: "student" }, "student-1"), true);
    assert.equal(await userCanAccessStudent({ id: "user-2", role: "student" }, "student-1"), false);
    assert.equal(await userCanAccessStudent({ id: "admin-1", role: "admin" }, "student-1"), true);
});
