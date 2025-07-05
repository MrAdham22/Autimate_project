const pool = require('../config/database');

class UserService {
  static async getAllUsers() {
    try {
      const [rows] = await pool.query('SELECT * FROM User');
      return rows;
    } catch (error) {
      throw new Error('Error fetching users: ' + error.message);
    }
  }

  static async getUserById(id) {
    try {
      const [rows] = await pool.query('SELECT * FROM User WHERE UserID = ?', [id]);
      return rows[0];
    } catch (error) {
      throw new Error('Error fetching user: ' + error.message);
    }
  }

  static async createUser(userData) {
    try {
      const [result] = await pool.query(
        'INSERT INTO User (Name, Email, Password) VALUES (?, ?, ?)',
        [userData.Name, userData.Email, userData.Password]
      );
      return { UserID: result.insertId, ...userData };
    } catch (error) {
      throw new Error('Error creating user: ' + error.message);
    }
  }

  static async updateUser(id, userData) {
    try {
      const [result] = await pool.query(
        'UPDATE User SET Name = ?, Email = ?, Password = ? WHERE UserID = ?',
        [userData.Name, userData.Email, userData.Password, id]
      );
      if (result.affectedRows === 0) {
        return null;
      }
      return { UserID: id, ...userData };
    } catch (error) {
      throw new Error('Error updating user: ' + error.message);
    }
  }

  static async deleteUser(id) {
    try {
      const [result] = await pool.query('DELETE FROM User WHERE UserID = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error('Error deleting user: ' + error.message);
    }
  }

  static async getUserByEmail(email) {
    try {
      const [rows] = await pool.query('SELECT * FROM User WHERE Email = ?', [email]);
      return rows[0];
    } catch (error) {
      throw new Error('Error fetching user by email: ' + error.message);
    }
  }
}

module.exports = UserService; 