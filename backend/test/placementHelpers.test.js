const test = require("node:test");
const assert = require("node:assert/strict");
const { studentMatchesPlacementEligibility } = require("../utils/placementHelpers");

test("placement eligibility accepts matching department, course, and semester", () => {
    const student = { department: "Computer Science", course: "B.Tech", semester: 6 };
    const drive = {
        eligibleDepartments: ["Computer Science"],
        eligibleCourses: ["B.Tech"],
        eligibleSemesters: [6]
    };
    assert.equal(studentMatchesPlacementEligibility(student, drive), true);
});

test("placement eligibility rejects mismatches", () => {
    const student = { department: "Mechanical", course: "B.Tech", semester: 4 };
    const drive = {
        eligibleDepartments: ["Computer Science"],
        eligibleCourses: ["B.Tech"],
        eligibleSemesters: [6]
    };
    assert.equal(studentMatchesPlacementEligibility(student, drive), false);
});

test("placement eligibility with no criteria allows eligible students", () => {
    assert.equal(studentMatchesPlacementEligibility(
        { department: "Civil", course: "B.Tech", semester: 5 },
        {}
    ), true);
});
