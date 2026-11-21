const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const { unauthorized, forbidden } = require('../utils/httpError');

const ROLES = Object.freeze({ PARENT: 'parent', THERAPIST: 'therapist' });

/** Issue a token for a parent or therapist. The payload is only { id, role }. */
function signToken(id, role) {
  return jwt.sign({ id, role }, jwtSecret, { expiresIn: jwtExpiresIn });
}

/** Rejects the request unless it carries a valid "Authorization: Bearer <token>" header. */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(unauthorized());

  try {
    const payload = jwt.verify(token, jwtSecret);
    if (!payload.id || !Object.values(ROLES).includes(payload.role)) {
      return next(unauthorized('Invalid token'));
    }
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch {
    next(unauthorized('Invalid or expired token'));
  }
}

/** Use after requireAuth: allows only the listed roles. */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(forbidden());
    next();
  };
}

module.exports = { ROLES, signToken, requireAuth, requireRole };
