'use strict';

/** Staff can inspect bookings; otherwise only assigned participants can. */
function canAccessBooking(user, booking) {
  if (!user || !booking) return false;
  if (['owner', 'admin', 'maintenance'].includes(user.role)) return true;
  return user.id === booking.instructor_id || user.id === booking.student_id;
}

module.exports = { canAccessBooking };
