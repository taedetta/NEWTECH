'use strict';

const NON_SCHEDULE_BLOCKING_STATUSES = new Set(['cancelled', 'completed']);

function normalizeStatus(status) {
  if (status === undefined || status === null || status === '') return null;
  return String(status).trim().toLowerCase();
}

function bookingBlocksSchedule(status) {
  const normalized = normalizeStatus(status);
  if (!normalized) return true;
  return !NON_SCHEDULE_BLOCKING_STATUSES.has(normalized);
}

function resultingBookingStatus(existingStatus, requestedStatus) {
  return normalizeStatus(requestedStatus) || normalizeStatus(existingStatus);
}

function shouldCheckBookingConflicts({ scheduleChanged, existingStatus, requestedStatus }) {
  const existingBlocks = bookingBlocksSchedule(existingStatus);
  const resultingBlocks = bookingBlocksSchedule(resultingBookingStatus(existingStatus, requestedStatus));
  return resultingBlocks && (Boolean(scheduleChanged) || !existingBlocks);
}

module.exports = {
  NON_SCHEDULE_BLOCKING_STATUSES,
  normalizeStatus,
  bookingBlocksSchedule,
  resultingBookingStatus,
  shouldCheckBookingConflicts,
};
