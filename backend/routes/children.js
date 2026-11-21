const express = require('express');
const pool = require('../config/database');
const { ROLES, requireRole } = require('../middleware/auth');
const { loadAccessibleChild } = require('../middleware/childAccess');
const ai = require('../services/aiService');
const v = require('../utils/validate');
const { notFound } = require('../utils/httpError');

const router = express.Router();
const GENDERS = ['Boy', 'Girl'];
const LEVELS = ['1', '2', '3'];
const LANGUAGES = ['en', 'ar'];

function readChildBody(body) {
  return {
    name: v.requiredString(body.name, 'Name', 100),
    age: v.intInRange(body.age, 'Age', 1, 18),
    gender: v.oneOf(body.gender, 'Gender', GENDERS),
    autismLevel: v.oneOf(String(body.autismLevel), 'Autism level', LEVELS),
    profileImage: v.optionalString(body.profileImage, 'Profile image', 2000),
  };
}

const language = (value) => (LANGUAGES.includes(value) ? value : 'en');

// ---------- Child profiles ----------

/** Parents get their own children; therapists get every child. */
router.get('/', async (req, res) => {
  const [children] =
    req.user.role === ROLES.THERAPIST
      ? await pool.execute('SELECT * FROM child ORDER BY Name')
      : await pool.execute('SELECT * FROM child WHERE UserID = ? ORDER BY Name', [req.user.id]);
  res.json({ children });
});

router.post('/', requireRole(ROLES.PARENT), async (req, res) => {
  const c = readChildBody(req.body);
  const [result] = await pool.execute(
    'INSERT INTO child (Name, Age, Gender, AutismLevel, ProfileImage, UserID) VALUES (?, ?, ?, ?, ?, ?)',
    [c.name, c.age, c.gender, c.autismLevel, c.profileImage, req.user.id]
  );
  res.status(201).json({ childId: result.insertId });
});

router.get('/:childId', loadAccessibleChild, (req, res) => res.json(req.child));

router.put('/:childId', requireRole(ROLES.PARENT), loadAccessibleChild, async (req, res) => {
  const c = readChildBody(req.body);
  await pool.execute(
    'UPDATE child SET Name = ?, Age = ?, Gender = ?, AutismLevel = ?, ProfileImage = ? WHERE ChildID = ?',
    [c.name, c.age, c.gender, c.autismLevel, c.profileImage, req.child.ChildID]
  );
  res.json({ childId: req.child.ChildID });
});

// ---------- Game sessions ----------

router.get('/:childId/sessions', loadAccessibleChild, async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT SessionID, GameID, PlayDate, CorrectAnswers, IncorrectAnswers FROM game_session WHERE ChildID = ? ORDER BY PlayDate',
    [req.child.ChildID]
  );
  res.json(rows);
});

router.get('/:childId/summary', loadAccessibleChild, async (req, res) => {
  res.json(await ai.getGameSummary(req.child.ChildID));
});

// ---------- Therapist comments ----------

router.get('/:childId/comments', loadAccessibleChild, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT c.CommentID, c.Comment AS comment, c.CreatedAt AS date,
            c.TherapistID AS therapistId, t.name AS therapistName
       FROM therapist_comment c
       LEFT JOIN therapist t ON t.id = c.TherapistID
      WHERE c.ChildID = ?
      ORDER BY c.CreatedAt DESC`,
    [req.child.ChildID]
  );
  res.json(rows);
});

router.post('/:childId/comments', requireRole(ROLES.THERAPIST), loadAccessibleChild, async (req, res) => {
  const comment = v.requiredString(req.body.comment, 'Comment', 2000);
  const [result] = await pool.execute(
    'INSERT INTO therapist_comment (ChildID, TherapistID, Comment) VALUES (?, ?, ?)',
    [req.child.ChildID, req.user.id, comment]
  );
  res.status(201).json({ CommentID: result.insertId, comment });
});

// ---------- AI insights (therapist reviews before parents see them) ----------

async function findInsight(childId, lang) {
  const [rows] = await pool.execute(
    'SELECT Insights, Source, IsApproved, UpdatedAt FROM ai_insight WHERE ChildID = ? AND Language = ?',
    [childId, lang]
  );
  if (!rows[0]) return null;
  const raw = rows[0].Insights;
  return {
    insights: typeof raw === 'string' ? JSON.parse(raw) : raw,
    source: rows[0].Source,
    isApproved: Boolean(rows[0].IsApproved),
    updatedAt: rows[0].UpdatedAt,
  };
}

/** Generates a fresh draft (AI, or rule-based if AI is unavailable) and resets approval. */
async function generateAndSave(childId, lang) {
  const { insights, source } = await ai.generateInsights(childId, lang);
  await pool.execute(
    `INSERT INTO ai_insight (ChildID, Language, Insights, Source, IsApproved) VALUES (?, ?, ?, ?, FALSE)
     ON DUPLICATE KEY UPDATE Insights = VALUES(Insights), Source = VALUES(Source), IsApproved = FALSE, ApprovedBy = NULL`,
    [childId, lang, JSON.stringify(insights), source]
  );
  return { insights, source, isApproved: false };
}

router.get('/:childId/insights', loadAccessibleChild, async (req, res) => {
  const lang = language(req.query.language);
  const childId = req.child.ChildID;
  let insight = await findInsight(childId, lang);

  if (req.user.role === ROLES.THERAPIST) {
    // Therapists see drafts; generate one on first view.
    if (!insight) insight = await generateAndSave(childId, lang);
    return res.json(insight);
  }

  // Parents only ever see insights a therapist has approved.
  if (!insight || !insight.isApproved) throw notFound('No approved insights yet');
  res.json({ insights: insight.insights, source: insight.source, isApproved: true });
});

router.post('/:childId/insights/approve', requireRole(ROLES.THERAPIST), loadAccessibleChild, async (req, res) => {
  const lang = language(req.body.language);
  const [result] = await pool.execute(
    'UPDATE ai_insight SET IsApproved = TRUE, ApprovedBy = ? WHERE ChildID = ? AND Language = ?',
    [req.user.id, req.child.ChildID, lang]
  );
  if (!result.affectedRows) throw notFound('There are no insights to approve yet');
  res.json({ success: true });
});

router.post('/:childId/insights/regenerate', requireRole(ROLES.THERAPIST), loadAccessibleChild, async (req, res) => {
  const lang = language(req.body.language);
  res.json(await generateAndSave(req.child.ChildID, lang));
});

// ---------- AI chat for parents ----------

router.post('/:childId/chat', requireRole(ROLES.PARENT), loadAccessibleChild, async (req, res) => {
  const message = v.requiredString(req.body.message, 'Message', 1000);
  const response = await ai.chat(req.child.ChildID, message, language(req.body.language));
  res.json({ response });
});

module.exports = router;
