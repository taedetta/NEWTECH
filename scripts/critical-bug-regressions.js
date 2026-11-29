'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const {
  bookingBlocksSchedule,
  resultingBookingStatus,
  shouldCheckBookingConflicts,
} = require('../lib/booking-status');
const { timeHmFromDate } = require('../lib/school-timezone');
const { moveBookingWindowToFlightDate } = require('../lib/flight-date-sync');

function repoFile(...parts) {
  return fs.readFileSync(path.join(__dirname, '..', ...parts), 'utf8');
}

function testBookingConflictDecisions() {
  assert.strictEqual(bookingBlocksSchedule('confirmed'), true);
  assert.strictEqual(bookingBlocksSchedule('completed'), false);
  assert.strictEqual(bookingBlocksSchedule('cancelled'), false);
  assert.strictEqual(resultingBookingStatus('cancelled', 'confirmed'), 'confirmed');

  assert.strictEqual(
    shouldCheckBookingConflicts({
      scheduleChanged: true,
      existingStatus: 'confirmed',
      requestedStatus: undefined,
    }),
    true,
    'active schedule edits must check conflicts, including admin/owner edits'
  );
  assert.strictEqual(
    shouldCheckBookingConflicts({
      scheduleChanged: false,
      existingStatus: 'cancelled',
      requestedStatus: 'confirmed',
    }),
    true,
    'reactivating cancelled/completed bookings must check conflicts even when times do not change'
  );
  assert.strictEqual(
    shouldCheckBookingConflicts({
      scheduleChanged: true,
      existingStatus: 'completed',
      requestedStatus: undefined,
    }),
    false,
    'completed/cancelled bookings that stay historical do not block the active schedule'
  );
}

function testFlightDateMovePreservesWindow() {
  const original = {
    start_time: '2026-01-15T15:30:00.000Z', // 10:30 ET
    end_time: '2026-01-15T17:00:00.000Z',   // 12:00 ET
  };
  const moved = moveBookingWindowToFlightDate(original, '2026-07-04');
  assert.strictEqual(timeHmFromDate(moved.startTime), '10:30');
  assert.strictEqual(moved.endTime.getTime() - moved.startTime.getTime(), 90 * 60 * 1000);
  assert.strictEqual(moved.startTime.toISOString(), '2026-07-04T14:30:00.000Z');
}

function testRouteGuardWiring() {
  const bookingsRoute = repoFile('routes', 'bookings-routes.js');
  assert.match(bookingsRoute, /shouldCheckBookingConflicts\(\{/);
  assert.match(bookingsRoute, /Only admins can edit completed or cancelled bookings/);
  assert.doesNotMatch(bookingsRoute, /const skipConflictCheck = isStaffHistoricalEdit/);

  const historyRoute = repoFile('routes', 'booking-history.js');
  assert.match(historyRoute, /if \(explicitFlightDate\) syncPatch\.flight_date = flight_date;/);
  assert.match(historyRoute, /if \(canEditManualBilling\(role\)\) \{/);
  assert.match(historyRoute, /canEditManualBilling\(role\) && instruction_charge_amount != null/);

  const instructorHoursRoute = repoFile('routes', 'instructor-hours.js');
  assert.match(instructorHoursRoute, /const canEditRates = \['owner', 'admin'\]\.includes\(role\);/);
  assert.match(instructorHoursRoute, /flightDateChanged:/);

  const syncFlightRecord = repoFile('lib', 'sync-flight-record.js');
  assert.doesNotMatch(syncFlightRecord, /new Date\(flightDate \+ 'T12:00:00Z'\)/);
  assert.match(syncFlightRecord, /moveBookingWindowToFlightDate/);
}

testBookingConflictDecisions();
testFlightDateMovePreservesWindow();
testRouteGuardWiring();

console.log('critical bug regression checks passed');
