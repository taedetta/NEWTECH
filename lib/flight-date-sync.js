'use strict';

const { calendarDateFromDate, timeHmFromDate, wallClockToUtc } = require('./school-timezone');

function dateOnly(value) {
  if (!value) return null;
  if (value instanceof Date) return calendarDateFromDate(value);
  return String(value).slice(0, 10);
}

function moveBookingWindowToFlightDate(booking, flightDate) {
  const start = new Date(booking.start_time);
  const end = new Date(booking.end_time);
  const durationMs = Number.isFinite(end.getTime() - start.getTime()) && end > start
    ? end.getTime() - start.getTime()
    : 60 * 60 * 1000;
  const movedStart = wallClockToUtc(dateOnly(flightDate), timeHmFromDate(start));
  return {
    startTime: movedStart,
    endTime: new Date(movedStart.getTime() + durationMs),
  };
}

module.exports = {
  dateOnly,
  moveBookingWindowToFlightDate,
};
