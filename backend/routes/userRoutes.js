const express = require('express');
const router = express.Router();
const UserController = require('../controllers/userController');
const ProgressCommentService = require('../services/progressCommentService');

// Get all users
router.get('/', UserController.getAllUsers);

// Get a single user
router.get('/:id', UserController.getUserById);

// Create a new user
router.post('/', UserController.createUser);

// Update a user
router.put('/:id', UserController.updateUser);

// Delete a user
router.delete('/:id', UserController.deleteUser);

// Get all children for a user
router.get('/:userId/children', async (req, res) => {
  const { userId } = req.params;
  try {
    const [rows] = await require('../config/database').execute(
      'SELECT * FROM Child WHERE UserID = ?',
      [userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Error fetching children:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Add therapist comment for a child
router.post('/:childId/comments', async (req, res) => {
  const { childId } = req.params;
  const { therapistId, comment } = req.body;
  if (!therapistId || !comment) {
    return res.status(400).json({ error: 'Missing therapistId or comment' });
  }
  try {
    const result = await ProgressCommentService.addComment(childId, therapistId, comment);
    res.status(201).json(result);
  } catch (err) {
    console.error('Error adding therapist comment:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get therapist comments for a child
router.get('/:childId/comments', async (req, res) => {
  const { childId } = req.params;
  try {
    const notes = await ProgressCommentService.getCommentsByChildId(childId);
    res.json(notes);
  } catch (err) {
    console.error('Error fetching therapist comments:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router; 