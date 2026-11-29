'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { canAccessBooking } = require('../lib/booking-access');
const { parseMeterValue } = require('../lib/meter-validation');

test('booking access allows staff and assigned participants only', () => {
  const booking = { student_id: 10, instructor_id: 20 };

  assert.equal(canAccessBooking({ id: 99, role: 'admin' }, booking), true);
  assert.equal(canAccessBooking({ id: 99, role: 'owner' }, booking), true);
  assert.equal(canAccessBooking({ id: 99, role: 'maintenance' }, booking), true);
  assert.equal(canAccessBooking({ id: 10, role: 'student' }, booking), true);
  assert.equal(canAccessBooking({ id: 20, role: 'instructor' }, booking), true);
  assert.equal(canAccessBooking({ id: 30, role: 'student' }, booking), false);
  assert.equal(canAccessBooking({ id: 30, role: 'renter' }, booking), false);
});

test('booking access rejects missing context', () => {
  assert.equal(canAccessBooking(null, { student_id: 1 }), false);
  assert.equal(canAccessBooking({ id: 1, role: 'student' }, null), false);
});

test('meter validation accepts finite non-negative values', () => {
  assert.deepEqual(parseMeterValue('1234.5', 'hobbs'), { value: 1234.5 });
  assert.deepEqual(parseMeterValue(0, 'tach'), { value: 0 });
});

test('meter validation rejects data-corrupting values', () => {
  assert.deepEqual(parseMeterValue('abc', 'hobbs'), { error: 'hobbs must be a valid number' });
  assert.deepEqual(parseMeterValue(Number.NaN, 'hobbs'), { error: 'hobbs must be a valid number' });
  assert.deepEqual(parseMeterValue(-1, 'tach'), { error: 'tach cannot be negative' });
  assert.deepEqual(parseMeterValue(100000, 'tach'), { error: 'tach exceeds maximum allowed value' });
});
