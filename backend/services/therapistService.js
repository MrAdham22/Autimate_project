const pool = require('../config/database');

class TherapistService {
  static async getTherapistByUsername(username) {
    const [rows] = await pool.query('SELECT * FROM therapists WHERE username = ?', [username]);
    return rows[0];
  }
  static async createTherapist(therapistData) {
    const [result] = await pool.query(
      'INSERT INTO therapists (name, username, password, specialty) VALUES (?, ?, ?, ?)',
      [therapistData.Name, therapistData.username, therapistData.password, therapistData.specialty || null]
    );
    return { id: result.insertId, ...therapistData };
  }
}

module.exports = TherapistService; 