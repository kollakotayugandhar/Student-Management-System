const test = require('node:test');
const assert = require('node:assert/strict');
const { buildEnterpriseModuleSummary } = require('../utils/erpHelpers');

test('buildEnterpriseModuleSummary aggregates counts for core enterprise modules', () => {
  const summary = buildEnterpriseModuleSummary({
    placements: [{ id: 1 }, { id: 2 }],
    events: [{ id: 1 }],
    alumni: [{ id: 1 }, { id: 2 }, { id: 3 }],
    employees: [{ id: 1 }, { id: 2 }],
    books: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }],
    rooms: [{ id: 1 }, { id: 2 }],
    vehicles: [{ id: 1 }]
  });

  assert.equal(summary.totalPlacements, 2);
  assert.equal(summary.totalEvents, 1);
  assert.equal(summary.totalAlumni, 3);
  assert.equal(summary.totalEmployees, 2);
  assert.equal(summary.totalBooks, 4);
  assert.equal(summary.totalRooms, 2);
  assert.equal(summary.totalVehicles, 1);
  assert.equal(summary.totalModules, 7);
});
