'use strict';

const NON_BLOCKING_STATUSES = new Set(['cancelled', 'completed']);
const HISTORICAL_STATUSES = new Set(['cancelled', 'completed']);
const ADMIN_ROLES = new Set(['owner', 'admin']);

function normalizeStatus(status) {
  return String(status || '').toLowerCase();
}

function isScheduleBlockingStatus(status) {
  return !NON_BLOCKING_STATUSES.has(normalizeStatus(status));
}

function isHistoricalStatus(status) {
  return HISTORICAL_STATUSES.has(normalizeStatus(status));
}

function shouldRunUpdateConflictCheck({ scheduleChanged, statusChanged, nextStatus }) {
  return isScheduleBlockingStatus(nextStatus) && (Boolean(scheduleChanged) || Boolean(statusChanged));
}

function requestedFieldSet(body) {
  return new Set(
    Object.entries(body || {})
      .filter(([, value]) => value !== undefined)
      .map(([key]) => key)
  );
}

function canEditHistoricalBooking(user, booking, body) {
  if (!isHistoricalStatus(booking?.status)) return true;
  if (ADMIN_ROLES.has(user?.role)) return true;

  const requested = requestedFieldSet(body);
  const isAssignedInstructor = user?.role === 'instructor' && user?.id === booking?.instructor_id;
  if (!isAssignedInstructor) return false;

  // Instructors may annotate their completed/cancelled flights, but fields that
  // alter schedule, participants, status, lesson type, or billing side effects
  // must stay on the admin/history workflows.
  return requested.size > 0 && [...requested].every((field) => field === 'notes');
}

module.exports = {
  isScheduleBlockingStatus,
  shouldRunUpdateConflictCheck,
  canEditHistoricalBooking,
};
