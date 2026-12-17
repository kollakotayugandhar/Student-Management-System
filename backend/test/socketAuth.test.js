const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const createSocketAuthMiddleware = require("../middleware/socketAuthMiddleware");

process.env.JWT_SECRET = "test-only-signing-secret-for-socket-auth";

const runMiddleware = (middleware, socket) => new Promise((resolve) => {
    middleware(socket, (error) => resolve(error || null));
});

test("socket identity is derived from the active database user, not handshake query values", async () => {
    const token = jwt.sign({ id: "user-1" }, process.env.JWT_SECRET);
    const socket = {
        handshake: { auth: { token }, query: { role: "admin", studentId: "other-student" } },
        data: {}
    };
    const middleware = createSocketAuthMiddleware(async () => ({
        _id: "user-1",
        role: "student",
        studentId: "student-1",
        facultyId: null,
        status: "active"
    }));

    const error = await runMiddleware(middleware, socket);

    assert.equal(error, null);
    assert.deepEqual(socket.data.user, {
        id: "user-1",
        role: "student",
        facultyId: null,
        studentId: "student-1"
    });
});

test("socket connections reject missing tokens and inactive users", async () => {
    const missingTokenError = await runMiddleware(createSocketAuthMiddleware(), {
        handshake: { auth: {}, query: { role: "admin" } },
        data: {}
    });
    const token = jwt.sign({ id: "user-2" }, process.env.JWT_SECRET);
    const inactiveUserError = await runMiddleware(createSocketAuthMiddleware(async () => ({
        _id: "user-2",
        role: "faculty",
        status: "inactive"
    })), {
        handshake: { auth: { token }, query: {} },
        data: {}
    });

    assert.ok(missingTokenError);
    assert.ok(inactiveUserError);
});
