const test = require("node:test");
const assert = require("node:assert/strict");
const {
    calculateOverdueFine,
    canDeactivateVehicle
} = require("../utils/libraryTransportHelpers");

test("overdue library fine uses elapsed days and configured rate", () => {
    const fine = calculateOverdueFine(
        "2026-12-10T23:59:59.999Z",
        5,
        "2026-12-15T00:00:00.000Z"
    );
    assert.equal(fine, 25);
});

test("library fine is zero before or on the due date", () => {
    assert.equal(
        calculateOverdueFine(
            "2026-12-15T23:59:59.999Z",
            5,
            "2026-12-15T00:00:00.000Z"
        ),
        0
    );
});

test("transport vehicle cannot deactivate while occupied", () => {
    assert.equal(canDeactivateVehicle(0), true);
    assert.equal(canDeactivateVehicle(1), false);
});
