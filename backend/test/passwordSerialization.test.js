const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("../models/User");
const Student = require("../models/Student");

test("user and student serialization omits password fields", () => {
    const user = new User({
        name: "Test User",
        email: "test@example.com",
        password: "bcrypt-hash"
    });
    const student = new Student({
        name: "Test Student",
        studentId: "STU-TEST-1",
        rollNumber: "ROLL-TEST-1",
        course: "Test Course",
        year: 1,
        password: "legacy-password"
    });

    for (const value of [user, student]) {
        assert.equal(Object.prototype.hasOwnProperty.call(value.toObject(), "password"), false);
        assert.equal(Object.prototype.hasOwnProperty.call(JSON.parse(JSON.stringify(value)), "password"), false);
    }
});
