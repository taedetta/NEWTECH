'use strict';

const NON_BLOCKING_STATUSES = new Set(['cancelled', 'completed']);
const PROTECTED_HISTORICAL_UPDATE_FIELDS = [
  'student_id',
  'instructor_id',
  'aircraft_id',
  'start_time',
  'end_time',
  'lesson_type',
  'status',
  'booking_type',
];

function normalizeBookingStatus(status) {
  return String(status || '').trim().toLowerCase();
}

function isHistoricalBookingStatus(status) {
  return NON_BLOCKING_STATUSES.has(normalizeBookingStatus(status));
}

function isScheduleBlockingStatus(status) {
  const normalized = normalizeBookingStatus(status || 'confirmed');
  return !NON_BLOCKING_STATUSES.has(normalized);
}

function resolveUpdatedBookingStatus(currentStatus, requestedStatus) {
  if (requestedStatus === undefined || requestedStatus === null || requestedStatus === '') {
    return currentStatus;
  }
  return requestedStatus;
}

function bookingUpdateNeedsConflictCheck({ currentStatus, nextStatus, scheduleChanged }) {
  if (!isScheduleBlockingStatus(nextStatus)) return false;
  const wasBlocking = isScheduleBlockingStatus(currentStatus);
  return Boolean(scheduleChanged || !wasBlocking);
}

function hasProtectedHistoricalBookingUpdate(body = {}) {
  return PROTECTED_HISTORICAL_UPDATE_FIELDS.some((field) => body[field] !== undefined);
}

function completedBookingSideEffectsNeedSync({ previousBooking, updatedBooking, lessonTypeChanged }) {
  if (normalizeBookingStatus(updatedBooking?.status) !== 'completed') return false;
  if (lessonTypeChanged) return true;
  if (normalizeBookingStatus(previousBooking?.status) !== 'completed') return true;
  return previousBooking?.student_id !== updatedBooking?.student_id
    || previousBooking?.instructor_id !== updatedBooking?.instructor_id
    || previousBooking?.aircraft_id !== updatedBooking?.aircraft_id;
}

module.exports = {
  bookingUpdateNeedsConflictCheck,
  completedBookingSideEffectsNeedSync,
  hasProtectedHistoricalBookingUpdate,
  isHistoricalBookingStatus,
  isScheduleBlockingStatus,
  PROTECTED_HISTORICAL_UPDATE_FIELDS,
  resolveUpdatedBookingStatus,
};
