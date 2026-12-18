const test = require("node:test");
const assert = require("node:assert/strict");
const CollegeSettings = require("../models/CollegeSettings");
const { getCollegeSettings } = require("../controllers/collegeSettingsController");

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

test("reading missing college settings returns defaults without creating a record", async () => {
    const originalFindOne = CollegeSettings.findOne;
    const originalFindOneAndUpdate = CollegeSettings.findOneAndUpdate;
    let response;

    CollegeSettings.findOne = async () => null;
    CollegeSettings.findOneAndUpdate = async () => {
        throw new Error("Read-only settings lookup attempted a write");
    };

    try {
        await getCollegeSettings({}, {
            json(value) {
                response = value;
            },
            status(code) {
                this.statusCode = code;
                return this;
            }
        });
    } finally {
        CollegeSettings.findOne = originalFindOne;
        CollegeSettings.findOneAndUpdate = originalFindOneAndUpdate;
    }

    assert.equal(response.success, true);
    assert.equal(response.data.collegeName, "Student Management System");
});
