const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Helper to convert ISO date to MySQL DATETIME
function toMySQLDateTime(dateString) {
  const d = new Date(dateString);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

// Save a new game session
router.post('/', async (req, res) => {
  const { ChildID, GameID, PlayDate, CorrectAnswers, IncorrectAnswers } = req.body;
  if (!ChildID || !GameID || !PlayDate) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const playDate = toMySQLDateTime(PlayDate);
    const [result] = await pool.execute(
      'INSERT INTO gamesession (ChildID, GameID, PlayDate, CorrectAnswers, IncorrectAnswers) VALUES (?, ?, ?, ?, ?)',
      [ChildID, GameID, playDate, CorrectAnswers || 0, IncorrectAnswers || 0]
    );
    res.json({ success: true, sessionId: result.insertId });
  } catch (err) {
    console.error('Error inserting game session:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get all game sessions for a child
router.get('/:childId', async (req, res) => {
  const { childId } = req.params;
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM gamesession WHERE ChildID = ?',
      [childId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching game sessions:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Add child profile (create or update)
router.post('/children', async (req, res) => {
  console.log('POST /api/children called with body:', req.body);
  const { name, age, gender, autismLevel, profileImage, userId } = req.body;
  if (!name || !age || !gender || !autismLevel || !userId) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    // Check if child exists (by name, age, gender)
    const [rows] = await pool.execute(
      'SELECT ChildID FROM Child WHERE Name = ? AND Age = ? AND Gender = ?',
      [name, age, gender]
    );
    if (rows.length > 0) {
      // Update profile image, autism level, and userId if needed
      await pool.execute(
        'UPDATE Child SET AutismLevel = ?, ProfileImage = ?, UserID = ? WHERE ChildID = ?',
        [autismLevel, profileImage, userId, rows[0].ChildID]
      );
      return res.json({ childId: rows[0].ChildID });
    }
    // Insert new child
    const [result] = await pool.execute(
      'INSERT INTO Child (Name, Age, Gender, AutismLevel, ProfileImage, UserID) VALUES (?, ?, ?, ?, ?, ?)',
      [name, age, gender, autismLevel, profileImage, userId]
    );
    res.json({ childId: result.insertId });
  } catch (err) {
    console.error('Error saving child profile:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router; 