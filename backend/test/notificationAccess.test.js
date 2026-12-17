const test = require("node:test");
const assert = require("node:assert/strict");
const Notification = require("../models/Notification");
const { getNotificationAccessFilter } = require("../controllers/notificationController");
const { getNotifications, markNotificationRead } = require("../controllers/notificationController");

test("students can access only their targeted notifications and broadcasts", () => {
    assert.deepEqual(
        getNotificationAccessFilter(
            { id: "user-1", role: "student", studentId: "student-1" },
            "admin"
        ),
        {
            $or: [
                { recipientRole: "all" },
                { recipientUserId: "user-1" },
                { studentId: "student-1" }
            ]
        }
    );
});

test("administrator notification access includes admin and broadcast records", () => {
    assert.deepEqual(
        getNotificationAccessFilter({ id: "admin-1", role: "admin" }),
        { $or: [{ recipientRole: { $in: ["super_admin", "admin", "all"] } }, { recipientUserId: "admin-1" }] }
    );
});

test("notification read state is tracked per user", async (t) => {
    const originalFind = Notification.find;
    const originalFindByIdAndUpdate = Notification.findByIdAndUpdate;
    let update;

    t.after(() => {
        Notification.find = originalFind;
        Notification.findByIdAndUpdate = originalFindByIdAndUpdate;
    });

    Notification.find = (filter) => {
        assert.deepEqual(filter.readBy, { $ne: "user-1" });
        return {
            populate() { return this; },
            sort() { return this; },
            limit: async () => [{
                isRead: false,
                readBy: ["user-1"],
                toObject: () => ({ _id: "notice-1", isRead: false, readBy: ["user-1"] })
            }]
        };
    };
    Notification.findByIdAndUpdate = async (_filter, updateValue) => {
        update = updateValue;
        return { _id: "notice-1" };
    };

    const user = { id: "user-1", role: "student", studentId: "student-1" };
    const listResponse = {
        json(body) {
            this.body = body;
        }
    };
    await getNotifications({ user, query: { unreadOnly: "true" } }, listResponse);
    assert.equal(listResponse.body.data[0].isRead, true);
    assert.equal(Object.prototype.hasOwnProperty.call(listResponse.body.data[0], "readBy"), false);

    const readResponse = {
        json(body) {
            this.body = body;
        }
    };
    await markNotificationRead({ user, params: { id: "notice-1" } }, readResponse);
    assert.deepEqual(update, { $addToSet: { readBy: "user-1" } });
});
