const test = require("node:test");
const assert = require("node:assert/strict");
const CollegeSettings = require("../models/CollegeSettings");

test("college settings accept valid branding values", async () => {
    const settings = new CollegeSettings({
        collegeName: "Central College",
        motto: "Learn and lead",
        email: "admin@centralcollege.edu",
        website: "https://centralcollege.edu",
        academicYear: "2026-2027"
    });
    await settings.validate();
    assert.equal(settings.settingsKey, "default");
});

test("college settings reject invalid email and website values", async () => {
    const settings = new CollegeSettings({
        collegeName: "Central College",
        email: "not-an-email",
        website: "ftp://centralcollege.edu"
    });
    await assert.rejects(settings.validate(), /ValidationError/);
});
