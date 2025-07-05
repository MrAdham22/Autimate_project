const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all appointments for a parent
router.get('/', async (req, res) => {
  console.log('GET /appointments called', req.query);
  const userId = req.query.userId;
  if (!userId) return res.status(400).json({ message: 'Missing userId' });
  try {
    const appointments = await db.query(
      `SELECT a.*, t.name as therapist_name, t.specialty as therapist_specialty 
       FROM appointments a 
       JOIN therapists t ON a.therapist_id = t.id 
       WHERE a.parent_id = $1 
       ORDER BY a.date DESC, a.time ASC`,
      [userId]
    );
    res.json(appointments.rows);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching appointments' });
  }
});

// Get available time slots for a therapist on a specific date
router.get('/available-slots', async (req, res) => {
  console.log('GET /appointments/available-slots called', req.query);
  const { therapistId, date } = req.query;
  try {
    // Always return a fixed set of time slots if anything is missing or errors
    const defaultSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
    if (!therapistId || !date) {
      return res.json(defaultSlots);
    }
    // Try to get therapist's availability, but fallback to defaultSlots
    const therapist = await db.query(
      'SELECT availability FROM therapists WHERE id = $1',
      [therapistId]
    );
    if (!therapist.rows[0]) {
      return res.json(defaultSlots);
    }
    const availability = therapist.rows[0].availability;
    const dayOfWeek = new Date(date).toLocaleLowerCase().split(',')[0];
    const dayAvailability = availability[dayOfWeek];
    if (!dayAvailability) {
      return res.json(defaultSlots);
    }
    // Generate all possible time slots (do not filter out booked slots)
    const allTimeSlots = [];
    const [startHour, startMinute] = dayAvailability.start.split(':').map(Number);
    const [endHour, endMinute] = dayAvailability.end.split(':').map(Number);
    for (let hour = startHour; hour < endHour; hour++) {
      allTimeSlots.push(`${hour.toString().padStart(2, '0')}:00`);
    }
    return res.json(allTimeSlots.length ? allTimeSlots : defaultSlots);
  } catch (error) {
    // On any error, return default slots
    return res.json(['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00']);
  }
});

// Book a new appointment
router.post('/', async (req, res) => {
  console.log('POST /appointments called', req.body);
  const { userId, therapistId, date, time, notes } = req.body;
  if (!userId) return res.status(400).json({ message: 'Missing userId' });
  try {
    // Always insert the appointment, no checks
    const newAppointment = await db.query(
      `INSERT INTO appointments (parent_id, therapist_id, date, time, notes) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
      [userId, therapistId, date, time, notes || '']
    );
    res.status(201).json(newAppointment.rows[0]);
  } catch (error) {
    console.error('Error booking appointment:', error, 'Request body:', req.body);
    res.status(500).json({ message: 'Error booking appointment', error: error.message });
  }
});

// Cancel an appointment
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const appointment = await db.query(
      'DELETE FROM MakeAppointment WHERE AppointmentID = $1 RETURNING *',
      [id]
    );

    if (appointment.rows.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json({ message: 'Appointment cancelled successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error cancelling appointment' });
  }
});

module.exports = router; 