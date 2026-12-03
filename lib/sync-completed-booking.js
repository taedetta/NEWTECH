'use strict';

function sameNullableValue(a, b) {
  if (a == null && b == null) return true;
  return String(a) === String(b);
}

function shouldSyncCompletedBookingSideEffects(booking, lessonType, previousBooking = null) {
  if (booking.status !== 'completed') return false;
  if (!previousBooking) return true;

  const nextLessonType = lessonType != null ? lessonType : booking.lesson_type;
  return !sameNullableValue(nextLessonType, previousBooking.lesson_type)
    || !sameNullableValue(booking.student_id, previousBooking.student_id)
    || !sameNullableValue(booking.instructor_id, previousBooking.instructor_id)
    || !sameNullableValue(booking.aircraft_id, previousBooking.aircraft_id)
    || !sameNullableValue(booking.booking_type, previousBooking.booking_type);
}

/** Sync flight_logs, instructor_hours, and charges after a completed booking row changes. */
async function syncCompletedBookingSideEffects(client, booking, lessonType, previousBooking = null) {
  if (!shouldSyncCompletedBookingSideEffects(booking, lessonType, previousBooking)) return null;
  const { syncFlightRecord } = require('./sync-flight-record');
  return syncFlightRecord(client, booking.id, {
    lesson_type: lessonType != null ? lessonType : booking.lesson_type,
  });
}

module.exports = {
  syncCompletedBookingSideEffects,
  shouldSyncCompletedBookingSideEffects,
};
