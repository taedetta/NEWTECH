'use strict';

function normalBookingStatus(status) {
  return String(status || '').trim().toLowerCase();
}

function bookingBlocksSchedule(status) {
  const normalized = normalBookingStatus(status);
  return normalized !== 'cancelled' && normalized !== 'completed';
}

function shouldRunUpdateConflictCheck({ scheduleChanged, statusChanged, nextStatus }) {
  return bookingBlocksSchedule(nextStatus) && Boolean(scheduleChanged || statusChanged);
}

module.exports = {
  bookingBlocksSchedule,
  normalBookingStatus,
  shouldRunUpdateConflictCheck,
};
