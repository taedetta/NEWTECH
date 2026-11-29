'use strict';

function parseMeterValue(value, fieldName) {
  const num = parseFloat(value);
  if (!Number.isFinite(num)) {
    return { error: `${fieldName} must be a valid number` };
  }
  if (num < 0) {
    return { error: `${fieldName} cannot be negative` };
  }
  if (num > 99999) {
    return { error: `${fieldName} exceeds maximum allowed value` };
  }
  return { value: num };
}

module.exports = { parseMeterValue };
