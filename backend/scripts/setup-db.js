/**
 * Creates the database and tables, then fills them with demo data.
 *
 *   npm run db:setup           create anything missing; add demo data if the database is empty
 *   npm run db:setup -- --reset   DROP the database first and start fresh (asks no questions!)
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { db } = require('../config/env');
const pool = require('../config/database');
const { getGameSummary, ruleBasedInsights } = require('../services/aiService');

const RESET = process.argv.includes('--reset');
const DEMO_PASSWORD = 'Demo@1234'; // demo accounts only — documented in the README

function daysAgo(n, hour = 17) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

function nextWorkday(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  while ([5, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); // skip Fri/Sat
  return d.toISOString().slice(0, 10);
}

async function seed(conn) {
  const [[{ n }]] = await conn.query('SELECT COUNT(*) AS n FROM users');
  if (n > 0) {
    console.log('Database already has data — skipping demo data.');
    return;
  }
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const [parent] = await conn.execute('INSERT INTO users (Name, Email, PasswordHash) VALUES (?, ?, ?)', [
    'Mona Hassan',
    'parent@autimate.app',
    hash,
  ]);
  const parentId = parent.insertId;

  const therapists = [
    ['Dr. Sara Adel', 'dr.sara', 'Speech & Language Therapist', '+20 100 000 0001', 'Nasr City, Cairo', 'MSc Speech-Language Pathology, Cairo University'],
    ['Dr. Omar Khaled', 'dr.omar', 'Behavioral Therapist (ABA)', '+20 100 000 0002', 'Maadi, Cairo', 'BCBA certified, 8 years with children on the spectrum'],
    ['Dr. Laila Mansour', 'dr.laila', 'Occupational Therapist', '+20 100 000 0003', 'Sheikh Zayed, Giza', 'Sensory integration specialist'],
  ];
  const therapistIds = [];
  for (const [name, username, specialty, phone, address, qualification] of therapists) {
    const [r] = await conn.execute(
      'INSERT INTO therapist (name, username, password_hash, specialty, phone, address, qualification) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, username, hash, specialty, phone, address, qualification]
    );
    therapistIds.push(r.insertId);
  }

  const [youssef] = await conn.execute(
    'INSERT INTO child (UserID, Name, Age, Gender, AutismLevel) VALUES (?, ?, ?, ?, ?)',
    [parentId, 'Youssef', 7, 'Boy', '1']
  );
  const [salma] = await conn.execute(
    'INSERT INTO child (UserID, Name, Age, Gender, AutismLevel) VALUES (?, ?, ?, ?, ?)',
    [parentId, 'Salma', 5, 'Girl', '2']
  );

  // Four weeks of play that slowly improves, so the progress charts tell a story.
  const sessions = [];
  for (const [childId, base] of [[youssef.insertId, 5], [salma.insertId, 3]]) {
    for (let day = 27; day >= 0; day -= 2) {
      const growth = Math.floor((27 - day) / 6);
      for (const gameId of [1, 2, 3]) {
        const correct = Math.min(10, base + growth + ((day + gameId) % 2));
        sessions.push([childId, gameId, daysAgo(day, 16 + gameId), correct, 10 - correct]);
      }
    }
  }
  await conn.query(
    'INSERT INTO game_session (ChildID, GameID, PlayDate, CorrectAnswers, IncorrectAnswers) VALUES ?',
    [sessions]
  );

  await conn.query('INSERT INTO therapist_comment (ChildID, TherapistID, Comment, CreatedAt) VALUES ?', [
    [
      [youssef.insertId, therapistIds[0], 'Great progress naming emotions this week. Keep practising "surprised" and "worried" at home with picture cards.', daysAgo(6)],
      [youssef.insertId, therapistIds[1], 'Morning routine game accuracy is up — try a visual schedule on the fridge to match the game steps.', daysAgo(2)],
      [salma.insertId, therapistIds[0], 'Salma enjoys the memory game. Short 10-minute sessions work better than long ones.', daysAgo(3)],
    ],
  ]);

  // Approved insights for Youssef, written from his game data by the same rules the API
  // falls back to when no AI provider is configured. Salma has none yet, so a therapist
  // can demo generating and approving them.
  for (const lang of ['en', 'ar']) {
    const summary = await getGameSummary(youssef.insertId);
    await conn.execute(
      'INSERT INTO ai_insight (ChildID, Language, Insights, Source, IsApproved, ApprovedBy) VALUES (?, ?, ?, ?, TRUE, ?)',
      [youssef.insertId, lang, JSON.stringify(ruleBasedInsights(summary, lang)), 'rules', therapistIds[0]]
    );
  }

  await conn.execute('INSERT INTO appointment (UserID, TherapistID, Date, Time, Notes) VALUES (?, ?, ?, ?, ?)', [
    parentId, therapistIds[0], nextWorkday(3), '11:00', 'Follow-up on emotion recognition',
  ]);

  console.log('Demo data added. Log in with:');
  console.log(`  Parent:    parent@autimate.app / ${DEMO_PASSWORD}`);
  console.log(`  Therapist: dr.sara / ${DEMO_PASSWORD}`);
}

async function main() {
  const { database, ...server } = db;
  if (!/^[A-Za-z0-9_]+$/.test(database)) throw new Error('DB_NAME may only contain letters, numbers and _');

  const conn = await mysql.createConnection({ ...server, multipleStatements: true });
  if (RESET) {
    console.log(`Dropping database "${database}"...`);
    await conn.query(`DROP DATABASE IF EXISTS \`${database}\``);
  }
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${database}\``);
  await conn.query(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
  console.log(`Schema ready in "${database}".`);
  await seed(conn);
  await conn.end();
  await pool.end();
}

main().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exit(1);
});
