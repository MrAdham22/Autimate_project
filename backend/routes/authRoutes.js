const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');

// Login route
router.post('/login', AuthController.login);

// Signup route
router.post('/signup', AuthController.signup);

// Therapist login route
router.post('/therapist-login', AuthController.therapistLogin);

// Therapist signup route
router.post('/therapist-signup', AuthController.therapistSignup);

module.exports = router; 