const test = require("node:test");
const assert = require("node:assert/strict");
const { studentMatchesAllocationClass } = require("../services/studentEnrollmentService");

test("class enrollment matches department, semester, and section", () => {
    const allocation = {
        department: "Computer Science",
        semester: 3,
        section: "A"
    };

    assert.equal(studentMatchesAllocationClass({
        department: "computer science",
        semester: null,
        year: 3,
        section: "a"
    }, allocation), true);

    assert.equal(studentMatchesAllocationClass({
        department: "Computer Science",
        semester: 4,
        year: 3,
        section: "A"
    }, allocation), false);
    assert.equal(studentMatchesAllocationClass({
        department: "Computer Science",
        semester: 3,
        section: "B"
    }, allocation), false);
});

test("class enrollment supports legacy course and year fields", () => {
    assert.equal(studentMatchesAllocationClass({
        course: "Computer Science",
        year: 3
    }, {
        department: "Computer Science",
        semester: 3,
        section: "A"
    }), true);
});
