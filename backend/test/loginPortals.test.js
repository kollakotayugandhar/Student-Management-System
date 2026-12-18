const test = require("node:test");
const assert = require("node:assert/strict");
const { getLoginPortals } = require("../controllers/authController");

test("public login portal list contains only the three main portals", () => {
    let response;
    getLoginPortals({}, {
        json(value) {
            response = value;
        }
    });

    assert.deepEqual(
        response.data.map(({ key }) => key),
        ["admin", "faculty", "student"]
    );
});
