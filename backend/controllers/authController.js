const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserService = require('../services/userService');
const TherapistService = require('../services/therapistService');

class AuthController {
  static async login(req, res) {
    try {
      const { email, password } = req.body;
      
      // Get user by email
      const user = await UserService.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      // Check password
      const isValidPassword = await bcrypt.compare(password, user.Password);
      if (!isValidPassword) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.UserID },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Remove password from response
      const { Password, ...userWithoutPassword } = user;

      res.json({
        token,
        user: userWithoutPassword
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  static async signup(req, res) {
    try {
      const { name, email, password } = req.body;

      // Check if user already exists
      const existingUser = await UserService.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: 'Email already in use' });
      }

      // Hash password
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      // Create user
      const newUser = await UserService.createUser({
        Name: name,
        Email: email,
        Password: passwordHash
      });

      // Generate JWT token
      const token = jwt.sign(
        { userId: newUser.UserID },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Remove password from response
      const { Password, ...userWithoutPassword } = newUser;

      res.status(201).json({
        token,
        user: userWithoutPassword
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  static async therapistLogin(req, res) {
    try {
      const { username, password } = req.body;
      const therapist = await TherapistService.getTherapistByUsername(username);
      if (!therapist) {
        return res.status(401).json({ message: 'Invalid username or password' });
      }
      const isValidPassword = await bcrypt.compare(password, therapist.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: 'Invalid username or password' });
      }
      const token = jwt.sign(
        { therapistId: therapist.TherapistID },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      const { password: pw, ...therapistWithoutPassword } = therapist;
      res.json({ token, therapist: therapistWithoutPassword });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }

  static async therapistSignup(req, res) {
    try {
      const { name, username, password, specialty } = req.body;
      // Check if therapist already exists
      const existingTherapist = await TherapistService.getTherapistByUsername(username);
      if (existingTherapist) {
        return res.status(400).json({ message: 'Username already in use' });
      }
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      // Create therapist
      const newTherapist = await TherapistService.createTherapist({
        Name: name,
        username,
        password: passwordHash,
        specialty
      });
      // Generate JWT token
      const token = jwt.sign(
        { therapistId: newTherapist.TherapistID },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      const { password: pw, ...therapistWithoutPassword } = newTherapist;
      res.status(201).json({ token, therapist: therapistWithoutPassword });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
}

module.exports = AuthController; 