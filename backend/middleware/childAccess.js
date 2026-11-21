const pool = require('../config/database');
const { ROLES } = require('./auth');
const { badRequest, forbidden, notFound } = require('../utils/httpError');

/**
 * Loads the child named by req.params.childId (or req.body.ChildID) and checks that
 * the logged-in user may see it:
 *   - a parent may only access their own children
 *   - a therapist may access any child (they review every child on the platform)
 * Sets req.child on success.
 */
async function loadAccessibleChild(req, res, next) {
  const childId = Number(req.params.childId ?? req.body?.ChildID);
  if (!Number.isInteger(childId) || childId <= 0) throw badRequest('A valid child id is required');

  const [rows] = await pool.execute('SELECT * FROM child WHERE ChildID = ?', [childId]);
  const child = rows[0];
  if (!child) throw notFound('Child not found');

  const isOwner = req.user.role === ROLES.PARENT && child.UserID === req.user.id;
  const isTherapist = req.user.role === ROLES.THERAPIST;
  if (!isOwner && !isTherapist) throw forbidden();

  req.child = child;
  next();
}

module.exports = { loadAccessibleChild };
