const express = require('express');
const pool = require('../config/database');
const { ROLES, requireRole } = require('../middleware/auth');
const { badRequest, notFound } = require('../utils/httpError');
const v = require('../utils/validate');

const router = express.Router();
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const PUBLIC_FIELDS = 'id, name, specialty, phone, address, qualification, availability';

/** Directory of therapists (no usernames or password hashes). */
router.get('/', async (req, res) => {
  const [rows] = await pool.execute(`SELECT ${PUBLIC_FIELDS} FROM therapist ORDER BY name`);
  res.json(rows);
});

router.get('/me', requireRole(ROLES.THERAPIST), async (req, res) => {
  const [rows] = await pool.execute(`SELECT ${PUBLIC_FIELDS}, username FROM therapist WHERE id = ?`, [req.user.id]);
  if (!rows[0]) throw notFound('Therapist not found');
  res.json(rows[0]);
});

router.patch('/me/availability', requireRole(ROLES.THERAPIST), async (req, res) => {
  const input = req.body.availability;
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw badRequest('availability must be an object like { "monday": { "start": "09:00", "end": "17:00" } }');
  }
  const availability = {};
  for (const [day, hours] of Object.entries(input)) {
    if (!DAYS.includes(day)) throw badRequest(`Unknown day: ${day}`);
    const start = v.time(hours?.start, `${day} start`);
    const end = v.time(hours?.end, `${day} end`);
    if (start >= end) throw badRequest(`${day}: start must be before end`);
    availability[day] = { start, end };
  }
  await pool.execute('UPDATE therapist SET availability = ? WHERE id = ?', [
    JSON.stringify(availability),
    req.user.id,
  ]);
  res.json({ availability });
});

module.exports = { router, DAYS };
