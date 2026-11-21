const express = require('express');
const pool = require('../config/database');
const { ROLES, requireRole } = require('../middleware/auth');
const { loadAccessibleChild } = require('../middleware/childAccess');
const v = require('../utils/validate');

const router = express.Router();

/** A parent records a finished game for one of their own children. */
router.post('/', requireRole(ROLES.PARENT), loadAccessibleChild, async (req, res) => {
  const gameId = v.intInRange(req.body.GameID, 'GameID', 1, 3);
  const correct = v.intInRange(req.body.CorrectAnswers ?? 0, 'CorrectAnswers', 0, 1000);
  const incorrect = v.intInRange(req.body.IncorrectAnswers ?? 0, 'IncorrectAnswers', 0, 1000);
  const played = req.body.PlayDate ? new Date(req.body.PlayDate) : new Date();
  const playDate = (isNaN(played) ? new Date() : played).toISOString().slice(0, 19).replace('T', ' ');

  const [result] = await pool.execute(
    'INSERT INTO game_session (ChildID, GameID, PlayDate, CorrectAnswers, IncorrectAnswers) VALUES (?, ?, ?, ?, ?)',
    [req.child.ChildID, gameId, playDate, correct, incorrect]
  );
  res.status(201).json({ success: true, sessionId: result.insertId });
});

module.exports = router;
