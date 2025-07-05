const pool = require('../config/database');

class DatabaseService {
  // Example method to get all users
  static async getAllUsers() {
    try {
      const [rows] = await pool.query('SELECT * FROM users');
      return rows;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  }

  // Example method to get a specific user
  static async getUserById(id) {
    try {
      const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
      return rows[0];
    } catch (error) {
      console.error('Error fetching user:', error);
      throw error;
    }
  }

  // Example method to create a new user
  static async createUser(userData) {
    try {
      const [result] = await pool.query(
        'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
        [userData.name, userData.email, userData.password]
      );
      return result.insertId;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  // Add more methods as needed for your specific use cases
}

module.exports = DatabaseService; 