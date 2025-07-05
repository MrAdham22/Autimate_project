const express = require('express');
const router = express.Router();
const db = require('../config/database');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Get all therapists
router.get('/', async (req, res) => {
  try {
    const [therapists] = await db.execute(
      'SELECT id, name, specialty, username, phone, address, qualification, availability FROM therapists'
    );
    res.json(therapists);
  } catch (error) {
    console.error('Error fetching therapists:', error);
    res.status(500).json({ message: 'Error fetching therapists' });
  }
});

// Register a new therapist
router.post('/register', async (req, res) => {
  const {
    name,
    username,
    password,
    specialty,
    phone,
    address,
    qualification,
    availability
  } = req.body;

  // Set default availability if not provided
  const defaultAvailability = {
    monday: { start: '09:00', end: '17:00' },
    tuesday: { start: '09:00', end: '17:00' },
    wednesday: { start: '09:00', end: '17:00' },
    thursday: { start: '09:00', end: '17:00' },
    friday: { start: '09:00', end: '17:00' }
  };
  const finalAvailability = availability ? availability : defaultAvailability;

  try {
    // Check if username already exists
    const [existingTherapist] = await db.execute(
      'SELECT id FROM therapists WHERE username = ?',
      [username]
    );

    if (existingTherapist.length > 0) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new therapist
    const [result] = await db.execute(
      `INSERT INTO therapists (
        name, username, password, specialty, phone, address, 
        qualification, availability
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        username,
        hashedPassword,
        specialty,
        phone,
        address,
        qualification,
        JSON.stringify(finalAvailability)
      ]
    );

    // Get the newly created therapist
    const [therapistRows] = await db.execute(
      'SELECT id, name, username, specialty, phone, address, qualification, availability FROM therapists WHERE id = ?',
      [result.insertId]
    );
    const newTherapist = therapistRows[0];

    // Generate JWT token
    const token = jwt.sign(
      { id: newTherapist.id, role: 'therapist' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      therapist: newTherapist,
      token
    });
  } catch (error) {
    res.status(500).json({ message: 'Error registering therapist' });
  }
});

// Login therapist
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    // Find therapist
    const [therapistRows] = await db.execute(
      'SELECT * FROM therapists WHERE username = ?',
      [username]
    );

    if (therapistRows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const therapist = therapistRows[0];

    // Check password
    const validPassword = await bcrypt.compare(password, therapist.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: therapist.id, role: 'therapist' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Remove password from response
    const { password: _, ...therapistWithoutPassword } = therapist;

    res.json({
      therapist: therapistWithoutPassword,
      token
    });
  } catch (error) {
    res.status(500).json({ message: 'Error logging in' });
  }
});

// Update therapist availability
router.patch('/availability', async (req, res) => {
  const { availability } = req.body;
  const therapistId = req.user.id; // From auth middleware

  try {
    const [updatedTherapist] = await db.execute(
      'UPDATE therapists SET availability = ? WHERE id = ?',
      [JSON.stringify(availability), therapistId]
    );

    if (updatedTherapist.affectedRows === 0) {
      return res.status(404).json({ message: 'Therapist not found' });
    }

    res.json({ availability });
  } catch (error) {
    res.status(500).json({ message: 'Error updating availability' });
  }
});

// Get therapist profile
router.get('/profile', async (req, res) => {
  const therapistId = req.user.id; // From auth middleware

  try {
    const [therapistRows] = await db.execute(
      'SELECT id, name, specialty, qualification, address, phone, availability FROM therapists WHERE id = ?',
      [therapistId]
    );

    if (therapistRows.length === 0) {
      return res.status(404).json({ message: 'Therapist not found' });
    }

    res.json(therapistRows[0]);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching therapist profile' });
  }
});

module.exports = router; 