const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { ROLES, requireRole } = require('../middleware/auth');
const v = require('../utils/validate');
const { conflict, notFound, unauthorized } = require('../utils/httpError');

const router = express.Router();
router.use(requireRole(ROLES.PARENT));

/** The logged-in parent's own account. There is deliberately no "list all users" endpoint. */
router.get('/me', async (req, res) => {
  const [rows] = await pool.execute('SELECT UserID, Name, Email FROM users WHERE UserID = ?', [req.user.id]);
  if (!rows[0]) throw notFound('User not found');
  res.json(rows[0]);
});

router.put('/me', async (req, res) => {
  const name = v.requiredString(req.body.name, 'Name', 100);
  const email = v.email(req.body.email);
  try {
    await pool.execute('UPDATE users SET Name = ?, Email = ? WHERE UserID = ?', [name, email, req.user.id]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw conflict('Email already in use');
    throw err;
  }
  res.json({ UserID: req.user.id, Name: name, Email: email });
});

/** Changing the password requires the current one, and the new one is always hashed. */
router.put('/me/password', async (req, res) => {
  const newPassword = v.password(req.body.newPassword);
  const [rows] = await pool.execute('SELECT PasswordHash FROM users WHERE UserID = ?', [req.user.id]);
  if (!rows[0] || !(await bcrypt.compare(String(req.body.currentPassword || ''), rows[0].PasswordHash))) {
    throw unauthorized('Current password is incorrect');
  }
  const hash = await bcrypt.hash(newPassword, 10);
  await pool.execute('UPDATE users SET PasswordHash = ? WHERE UserID = ?', [hash, req.user.id]);
  res.json({ message: 'Password updated' });
});

module.exports = router;
