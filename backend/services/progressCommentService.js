const pool = require('../config/database');

class ProgressCommentService {
  static async addComment(childId, therapistId, comment) {
    const [result] = await pool.query(
      'INSERT INTO Progress (ChildID, TherapistID, Notes, Timestamp, GameID, Score) VALUES (?, ?, ?, NOW(), NULL, NULL)',
      [childId, therapistId, comment]
    );
    return { ProgressID: result.insertId, childId, therapistId, comment };
  }

  static async getCommentsByChildId(childId) {
    const [rows] = await pool.query(
      `SELECT p.ProgressID, p.Notes as comment, p.Timestamp as date, p.TherapistID as therapistId, t.name as therapistName
       FROM Progress p
       LEFT JOIN therapists t ON p.TherapistID = t.id
       WHERE p.ChildID = ? AND p.Notes IS NOT NULL AND p.GameID IS NULL
       ORDER BY p.Timestamp DESC`,
      [childId]
    );
    return rows;
  }
}

module.exports = ProgressCommentService; 