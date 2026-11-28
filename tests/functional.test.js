// Functional tests (unit tests) for the reservation helper functions in my-reservations.js
// Run with:  node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

// Load the browser script in an isolated context with simple stand-ins for the browser and Firebase,
// so the real project code is tested without being changed.
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'my-reservations.js'), 'utf8');
const sandbox = {
  window: {},
  document: {
    getElementById: () => null,
    addEventListener: () => {},
    querySelector: () => null,
    querySelectorAll: () => []
  },
  firebase: {
    auth: () => ({ onAuthStateChanged: () => {} }),
    database: () => ({})
  },
  console
};
vm.createContext(sandbox);
vm.runInContext(source, sandbox);

test('normalizeBookingStatus: booking without status is active', () => {
  assert.strictEqual(sandbox.normalizeBookingStatus({}), 'active');
});

test('normalizeBookingStatus: status "active" stays active', () => {
  assert.strictEqual(sandbox.normalizeBookingStatus({ status: 'active' }), 'active');
});

test('normalizeBookingStatus: "cancelled" is cancelled', () => {
  assert.strictEqual(sandbox.normalizeBookingStatus({ status: 'cancelled' }), 'cancelled');
});

test('normalizeBookingStatus: US spelling "canceled" is cancelled', () => {
  assert.strictEqual(sandbox.normalizeBookingStatus({ status: 'canceled' }), 'cancelled');
});

test('normalizeBookingStatus: "refunded" is treated as cancelled', () => {
  assert.strictEqual(sandbox.normalizeBookingStatus({ status: 'refunded' }), 'cancelled');
});

test('normalizeBookingStatus: status is not case sensitive and ignores spaces', () => {
  assert.strictEqual(sandbox.normalizeBookingStatus({ status: '  CANCELLED ' }), 'cancelled');
});

test('getReservationDateValue: travelDate has priority over date', () => {
  assert.strictEqual(sandbox.getReservationDateValue({ travelDate: '2026-12-01', date: '2026-11-01' }), '2026-12-01');
});

test('getReservationDateValue: uses date when travelDate is missing', () => {
  assert.strictEqual(sandbox.getReservationDateValue({ date: '2026-11-01' }), '2026-11-01');
});

test('getReservationDateValue: falls back to the first 10 characters of createdAt', () => {
  assert.strictEqual(sandbox.getReservationDateValue({ createdAt: '2026-10-05T10:30:00.000Z' }), '2026-10-05');
});

test('getReservationDateValue: returns empty text when no date exists', () => {
  assert.strictEqual(sandbox.getReservationDateValue({}), '');
});

test('escapeHtml: dangerous characters are escaped', () => {
  assert.strictEqual(sandbox.escapeHtml('<b>"Hi" & \'you\'</b>'),
    '&lt;b&gt;&quot;Hi&quot; &amp; &#039;you&#039;&lt;/b&gt;');
});
