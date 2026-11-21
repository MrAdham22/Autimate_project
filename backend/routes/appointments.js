const express = require('express');
const pool = require('../config/database');
const { ROLES, requireRole } = require('../middleware/auth');
const { DAYS } = require('./therapists');
const v = require('../utils/validate');
const { badRequest, conflict, forbidden, notFound } = require('../utils/httpError');

const router = express.Router();

/** Hourly slots inside the therapist's working hours for that weekday, minus booked ones. */
async function availableSlots(therapistId, date) {
  const [rows] = await pool.execute('SELECT availability FROM therapist WHERE id = ?', [therapistId]);
  if (!rows[0]) throw notFound('Therapist not found');

  const raw = rows[0].availability;
  const availability = typeof raw === 'string' ? JSON.parse(raw) : raw || {};
  const day = DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
  const hours = availability[day];
  if (!hours) return [];

  const startHour = Number(hours.start.split(':')[0]);
  const endHour = Number(hours.end.split(':')[0]);
  const all = [];
  for (let h = startHour; h < endHour; h++) all.push(`${String(h).padStart(2, '0')}:00`);

  const [booked] = await pool.execute(
    "SELECT TIME_FORMAT(Time, '%H:%i') AS t FROM appointment WHERE TherapistID = ? AND Date = ?",
    [therapistId, date]
  );
  const taken = new Set(booked.map((b) => b.t));
  return all.filter((slot) => !taken.has(slot));
}

const today = () => new Date().toISOString().slice(0, 10);

/** Parents see their bookings; therapists see bookings made with them. */
router.get('/', async (req, res) => {
  const isTherapist = req.user.role === ROLES.THERAPIST;
  const [rows] = await pool.execute(
    `SELECT a.AppointmentID AS id, a.Date AS date, TIME_FORMAT(a.Time, '%H:%i') AS time,
            a.Notes AS notes, a.Status AS status,
            t.id AS therapistId, t.name AS therapistName, t.specialty AS therapistSpecialty,
            u.Name AS parentName
       FROM appointment a
       JOIN therapist t ON t.id = a.TherapistID
       JOIN users u ON u.UserID = a.UserID
      WHERE ${isTherapist ? 'a.TherapistID' : 'a.UserID'} = ?
      ORDER BY a.Date, a.Time`,
    [req.user.id]
  );
  res.json(rows);
});

router.get('/available-slots', async (req, res) => {
  const therapistId = v.intInRange(req.query.therapistId, 'therapistId', 1, 2 ** 31 - 1);
  const date = v.isoDate(req.query.date);
  res.json(date < today() ? [] : await availableSlots(therapistId, date));
});

router.post('/', requireRole(ROLES.PARENT), async (req, res) => {
  const therapistId = v.intInRange(req.body.therapistId, 'therapistId', 1, 2 ** 31 - 1);
  const date = v.isoDate(req.body.date);
  const time = v.time(req.body.time);
  const notes = v.optionalString(req.body.notes, 'Notes', 1000);
  if (date < today()) throw badRequest('Appointments cannot be booked in the past');

  const slots = await availableSlots(therapistId, date);
  if (!slots.includes(time)) throw conflict('That time slot is not available');

  try {
    const [result] = await pool.execute(
      'INSERT INTO appointment (UserID, TherapistID, Date, Time, Notes) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, therapistId, date, time, notes]
    );
    res.status(201).json({ id: result.insertId, therapistId, date, time, notes, status: 'upcoming' });
  } catch (err) {
    // The unique key on (TherapistID, Date, Time) catches two parents booking at once.
    if (err.code === 'ER_DUP_ENTRY') throw conflict('That time slot was just booked by someone else');
    throw err;
  }
});

/** The parent who booked, or the therapist it was booked with, can cancel. */
router.delete('/:id', async (req, res) => {
  const id = v.intInRange(req.params.id, 'id', 1, 2 ** 31 - 1);
  const [rows] = await pool.execute('SELECT UserID, TherapistID FROM appointment WHERE AppointmentID = ?', [id]);
  const appt = rows[0];
  if (!appt) throw notFound('Appointment not found');

  const owns =
    (req.user.role === ROLES.PARENT && appt.UserID === req.user.id) ||
    (req.user.role === ROLES.THERAPIST && appt.TherapistID === req.user.id);
  if (!owns) throw forbidden();

  await pool.execute('DELETE FROM appointment WHERE AppointmentID = ?', [id]);
  res.json({ message: 'Appointment cancelled' });
});

module.exports = router;
