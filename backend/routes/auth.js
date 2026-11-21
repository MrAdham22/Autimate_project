const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { ROLES, signToken } = require('../middleware/auth');
const v = require('../utils/validate');
const { unauthorized, conflict } = require('../utils/httpError');

const router = express.Router();
const BCRYPT_ROUNDS = 10;

// Compared against when the account does not exist, so a wrong email and a wrong
// password take the same time and an attacker cannot tell which accounts exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

const publicUser = (u) => ({ UserID: u.UserID, Name: u.Name, Email: u.Email });
const publicTherapist = (t) => ({
  id: t.id,
  name: t.name,
  username: t.username,
  specialty: t.specialty,
  phone: t.phone,
  address: t.address,
  qualification: t.qualification,
});

// ---------- Parents ----------

router.post('/signup', async (req, res) => {
  const name = v.requiredString(req.body.name, 'Name', 100);
  const email = v.email(req.body.email);
  const password = v.password(req.body.password);

  const [existing] = await pool.execute('SELECT UserID FROM users WHERE Email = ?', [email]);
  if (existing.length) throw conflict('Email already in use');

  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const [result] = await pool.execute(
    'INSERT INTO users (Name, Email, PasswordHash) VALUES (?, ?, ?)',
    [name, email, hash]
  );
  const user = { UserID: result.insertId, Name: name, Email: email };
  res.status(201).json({ token: signToken(user.UserID, ROLES.PARENT), user, role: ROLES.PARENT });
});

router.post('/login', async (req, res) => {
  const email = v.email(req.body.email);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const [rows] = await pool.execute('SELECT * FROM users WHERE Email = ?', [email]);
  const user = rows[0];
  const ok = await bcrypt.compare(password, user ? user.PasswordHash : DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Invalid email or password');

  res.json({ token: signToken(user.UserID, ROLES.PARENT), user: publicUser(user), role: ROLES.PARENT });
});

// ---------- Therapists ----------

router.post('/therapist-signup', async (req, res) => {
  const name = v.requiredString(req.body.name, 'Name');
  const username = v.requiredString(req.body.username, 'Username', 50).toLowerCase();
  const password = v.password(req.body.password);
  const specialty = v.requiredString(req.body.specialty, 'Specialty');
  const phone = v.optionalString(req.body.phone, 'Phone', 20);
  const address = v.optionalString(req.body.address, 'Address', 500);
  const qualification = v.optionalString(req.body.qualification, 'Qualification', 1000);

  const [existing] = await pool.execute('SELECT id FROM therapist WHERE username = ?', [username]);
  if (existing.length) throw conflict('Username already in use');

  const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const [result] = await pool.execute(
    `INSERT INTO therapist (name, username, password_hash, specialty, phone, address, qualification)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [name, username, hash, specialty, phone, address, qualification]
  );
  const therapist = { id: result.insertId, name, username, specialty, phone, address, qualification };
  res.status(201).json({ token: signToken(therapist.id, ROLES.THERAPIST), therapist, role: ROLES.THERAPIST });
});

router.post('/therapist-login', async (req, res) => {
  const username = v.requiredString(req.body.username, 'Username', 50).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const [rows] = await pool.execute('SELECT * FROM therapist WHERE username = ?', [username]);
  const therapist = rows[0];
  const ok = await bcrypt.compare(password, therapist ? therapist.password_hash : DUMMY_HASH);
  if (!therapist || !ok) throw unauthorized('Invalid username or password');

  res.json({
    token: signToken(therapist.id, ROLES.THERAPIST),
    therapist: publicTherapist(therapist),
    role: ROLES.THERAPIST,
  });
});

module.exports = router;
