'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const {
  shouldRunUpdateConflictCheck,
  canEditHistoricalBooking,
} = require('../lib/booking-update-policy');
const {
  shouldSyncCompletedBookingSideEffects,
} = require('../lib/sync-completed-booking');

function testBookingConflictDecision() {
  assert.strictEqual(shouldRunUpdateConflictCheck({
    scheduleChanged: true,
    statusChanged: false,
    nextStatus: 'confirmed',
  }), true, 'active schedule edits must run conflict checks');

  assert.strictEqual(shouldRunUpdateConflictCheck({
    scheduleChanged: false,
    statusChanged: true,
    nextStatus: 'confirmed',
  }), true, 'reactivating a schedule-blocking booking must run conflict checks');

  assert.strictEqual(shouldRunUpdateConflictCheck({
    scheduleChanged: true,
    statusChanged: false,
    nextStatus: 'completed',
  }), false, 'historical edits that remain non-blocking should not run schedule conflicts');
}

function testHistoricalEditPolicy() {
  const completed = { status: 'completed', instructor_id: 7 };

  assert.strictEqual(canEditHistoricalBooking(
    { id: 1, role: 'admin' },
    completed,
    { lesson_type: 'Discovery Flight' }
  ), true, 'admins may correct completed bookings through staff workflows');

  assert.strictEqual(canEditHistoricalBooking(
    { id: 7, role: 'instructor' },
    completed,
    { notes: 'Corrected debrief note' }
  ), true, 'assigned instructors may annotate historical bookings');

  assert.strictEqual(canEditHistoricalBooking(
    { id: 7, role: 'instructor' },
    completed,
    { lesson_type: 'Discovery Flight' }
  ), false, 'instructors must not change billing-affecting historical fields');

  assert.strictEqual(canEditHistoricalBooking(
    { id: 9, role: 'student' },
    { status: 'cancelled', instructor_id: 7 },
    { notes: 'Please restore' }
  ), false, 'students/renters must not mutate historical bookings');
}

function testRouteWiring() {
  const routeSrc = fs.readFileSync(path.join(__dirname, '..', 'routes', 'bookings-routes.js'), 'utf8');
  assert(
    routeSrc.includes('shouldRunUpdateConflictCheck({ scheduleChanged, statusChanged, nextStatus })'),
    'booking PUT must use shared conflict decision helper'
  );
  assert(
    routeSrc.includes('canEditHistoricalBooking(req.user, b, req.body)'),
    'booking PUT must enforce historical edit policy'
  );
  assert(
    routeSrc.includes('Booking status changes must use the complete or cancel workflow'),
    'generic booking PUT must not bypass complete/cancel workflows'
  );
  assert(
    routeSrc.includes('const statusForUpdate = status !== undefined && status !== null && status !== \'\''),
    'blank status values must not overwrite the booking status'
  );
  assert(
    !routeSrc.includes('const skipConflictCheck = isStaffHistoricalEdit'),
    'admin schedule edits must not skip conflict checks'
  );
}

function testCompletedBookingSyncPolicy() {
  const previous = {
    status: 'completed',
    lesson_type: 'Cross Country',
    student_id: 10,
    instructor_id: 7,
    aircraft_id: 3,
    booking_type: 'dual',
  };

  assert.strictEqual(shouldSyncCompletedBookingSideEffects(
    { ...previous, notes: 'Updated debrief' },
    previous.lesson_type,
    previous
  ), false, 'notes-only historical edits must not recalculate completed-flight billing');

  assert.strictEqual(shouldSyncCompletedBookingSideEffects(
    { ...previous, lesson_type: 'Discovery Flight' },
    'Discovery Flight',
    previous
  ), true, 'lesson-type corrections must still sync completed-flight billing');
}

testBookingConflictDecision();
testHistoricalEditPolicy();
testRouteWiring();
testCompletedBookingSyncPolicy();

console.log('critical bug regression checks passed');
