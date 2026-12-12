'use strict';

const assert = require('assert');
const {
  bookingUpdateNeedsConflictCheck,
  completedBookingSideEffectsNeedSync,
  hasProtectedHistoricalBookingUpdate,
  isHistoricalBookingStatus,
  isScheduleBlockingStatus,
  resolveUpdatedBookingStatus,
} = require('../lib/booking-status');

function run() {
  assert.strictEqual(isScheduleBlockingStatus('confirmed'), true, 'confirmed bookings block the schedule');
  assert.strictEqual(isScheduleBlockingStatus('completed'), false, 'completed bookings do not block the schedule');
  assert.strictEqual(isScheduleBlockingStatus('cancelled'), false, 'cancelled bookings do not block the schedule');
  assert.strictEqual(isHistoricalBookingStatus('completed'), true, 'completed is historical');

  assert.strictEqual(
    bookingUpdateNeedsConflictCheck({
      currentStatus: 'confirmed',
      nextStatus: resolveUpdatedBookingStatus('confirmed', undefined),
      scheduleChanged: true,
    }),
    true,
    'active schedule edits must check conflicts'
  );

  assert.strictEqual(
    bookingUpdateNeedsConflictCheck({
      currentStatus: 'cancelled',
      nextStatus: resolveUpdatedBookingStatus('cancelled', 'confirmed'),
      scheduleChanged: false,
    }),
    true,
    'reactivating a cancelled booking must check conflicts even when times do not change'
  );

  assert.strictEqual(
    bookingUpdateNeedsConflictCheck({
      currentStatus: 'completed',
      nextStatus: resolveUpdatedBookingStatus('completed', undefined),
      scheduleChanged: true,
    }),
    false,
    'historical edits that remain non-blocking do not need schedule conflicts'
  );

  assert.strictEqual(hasProtectedHistoricalBookingUpdate({ notes: 'called student' }), false, 'notes are allowed for historical records');
  assert.strictEqual(hasProtectedHistoricalBookingUpdate({ lesson_type: 'Discovery Flight' }), true, 'lesson type changes can rebill historical records');
  assert.strictEqual(hasProtectedHistoricalBookingUpdate({ start_time: '2026-07-02T12:00:00Z' }), true, 'time changes can rewrite historical records');

  assert.strictEqual(
    completedBookingSideEffectsNeedSync({
      previousBooking: { status: 'completed', student_id: 1, instructor_id: 2, aircraft_id: 3 },
      updatedBooking: { status: 'completed', student_id: 1, instructor_id: 2, aircraft_id: 3 },
      lessonTypeChanged: false,
    }),
    false,
    'notes-only completed booking edits must not recalculate historical charges'
  );

  assert.strictEqual(
    completedBookingSideEffectsNeedSync({
      previousBooking: { status: 'completed', student_id: 1, instructor_id: 2, aircraft_id: 3 },
      updatedBooking: { status: 'completed', student_id: 1, instructor_id: 2, aircraft_id: 3 },
      lessonTypeChanged: true,
    }),
    true,
    'lesson type edits on completed bookings intentionally resync flight charges'
  );
}

run();
console.log('critical bug regression checks passed');
