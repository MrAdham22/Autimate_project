const { badRequest } = require('./httpError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

/** Returns a trimmed non-empty string or throws 400. */
function requiredString(value, field, max = 255) {
  if (typeof value !== 'string' || !value.trim()) throw badRequest(`${field} is required`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw badRequest(`${field} must be at most ${max} characters`);
  return trimmed;
}

function optionalString(value, field, max = 255) {
  if (value === undefined || value === null || value === '') return null;
  return requiredString(value, field, max);
}

function email(value) {
  const v = requiredString(value, 'Email', 100).toLowerCase();
  if (!EMAIL_RE.test(v)) throw badRequest('Email is not valid');
  return v;
}

function password(value) {
  if (typeof value !== 'string' || value.length < MIN_PASSWORD) {
    throw badRequest(`Password must be at least ${MIN_PASSWORD} characters`);
  }
  if (value.length > 72) throw badRequest('Password must be at most 72 characters'); // bcrypt limit
  return value;
}

function intInRange(value, field, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw badRequest(`${field} must be a whole number between ${min} and ${max}`);
  }
  return n;
}

function oneOf(value, field, allowed) {
  if (!allowed.includes(value)) throw badRequest(`${field} must be one of: ${allowed.join(', ')}`);
  return value;
}

/** YYYY-MM-DD */
function isoDate(value, field = 'Date') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(Date.parse(value))) {
    throw badRequest(`${field} must be in YYYY-MM-DD format`);
  }
  return value;
}

/** HH:MM */
function time(value, field = 'Time') {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw badRequest(`${field} must be in HH:MM format`);
  }
  return value;
}

module.exports = { requiredString, optionalString, email, password, intInRange, oneOf, isoDate, time };
