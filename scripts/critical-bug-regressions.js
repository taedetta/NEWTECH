'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const {
  bookingBlocksSchedule,
  shouldRunUpdateConflictCheck,
} = require('../lib/booking-status');

function testBookingUpdateConflictDecision() {
  assert.strictEqual(bookingBlocksSchedule('confirmed'), true);
  assert.strictEqual(bookingBlocksSchedule('cancelled'), false);
  assert.strictEqual(bookingBlocksSchedule('completed'), false);

  assert.strictEqual(shouldRunUpdateConflictCheck({
    scheduleChanged: true,
    statusChanged: false,
    nextStatus: 'confirmed',
  }), true, 'active booking reschedules must run conflict checks');

  assert.strictEqual(shouldRunUpdateConflictCheck({
    scheduleChanged: false,
    statusChanged: true,
    nextStatus: 'confirmed',
  }), true, 'reactivating a non-blocking booking must run conflict checks');

  assert.strictEqual(shouldRunUpdateConflictCheck({
    scheduleChanged: true,
    statusChanged: false,
    nextStatus: 'completed',
  }), false, 'historical edits that remain non-blocking do not need schedule conflicts');
}

function testBookingRouteWiring() {
  const bookingsSrc = fs.readFileSync(path.join(__dirname, '..', 'routes', 'bookings-routes.js'), 'utf8');
  const routeStart = bookingsSrc.indexOf("router.put('/:id'");
  const routeEnd = bookingsSrc.indexOf("router.delete('/:id'", routeStart);
  assert(routeStart >= 0 && routeEnd > routeStart, 'booking update route not found');
  const routeSrc = bookingsSrc.slice(routeStart, routeEnd);

  assert(
    routeSrc.includes('shouldRunUpdateConflictCheck({ scheduleChanged, statusChanged, nextStatus })'),
    'booking update route must use the shared conflict-check decision'
  );
  assert(
    !routeSrc.includes('const skipConflictCheck = isStaffHistoricalEdit'),
    'admin and reactivation updates must not bypass schedule conflict checks'
  );
  assert(
    routeSrc.includes('const isStaffHistoricalEdit = isHistoricalBooking && (isAdmin || isAssignedInstructor)'),
    'active admin edits must not be treated as historical edits'
  );
}

testBookingUpdateConflictDecision();
testBookingRouteWiring();

console.log('critical-bug regressions passed');
