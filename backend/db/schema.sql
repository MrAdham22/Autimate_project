-- Autimate database schema (MySQL 8)
-- Run with:  npm run db:setup   (creates the database, tables and demo data)
-- Table names are lowercase so the schema behaves the same on Windows and Linux.

CREATE TABLE IF NOT EXISTS users (
  UserID        INT AUTO_INCREMENT PRIMARY KEY,
  Name          VARCHAR(100) NOT NULL,
  Email         VARCHAR(100) NOT NULL UNIQUE,
  PasswordHash  VARCHAR(100) NOT NULL,
  CreatedAt     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS therapist (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(255) NOT NULL,
  username       VARCHAR(50)  NOT NULL UNIQUE,
  password_hash  VARCHAR(100) NOT NULL,
  specialty      VARCHAR(255) NOT NULL,
  phone          VARCHAR(20),
  address        VARCHAR(500),
  qualification  VARCHAR(1000),
  availability   JSON NOT NULL DEFAULT (JSON_OBJECT(
                   'sunday',    JSON_OBJECT('start', '09:00', 'end', '17:00'),
                   'monday',    JSON_OBJECT('start', '09:00', 'end', '17:00'),
                   'tuesday',   JSON_OBJECT('start', '09:00', 'end', '17:00'),
                   'wednesday', JSON_OBJECT('start', '09:00', 'end', '17:00'),
                   'thursday',  JSON_OBJECT('start', '09:00', 'end', '17:00'))),
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS child (
  ChildID       INT AUTO_INCREMENT PRIMARY KEY,
  UserID        INT NOT NULL,
  Name          VARCHAR(100) NOT NULL,
  Age           TINYINT UNSIGNED NOT NULL CHECK (Age BETWEEN 1 AND 18),
  Gender        ENUM('Boy', 'Girl') NOT NULL,
  AutismLevel   ENUM('1', '2', '3') NOT NULL,
  ProfileImage  VARCHAR(2000),
  CreatedAt     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_child_user FOREIGN KEY (UserID) REFERENCES users(UserID) ON DELETE CASCADE,
  INDEX idx_child_user (UserID)
);

CREATE TABLE IF NOT EXISTS game (
  GameID      TINYINT UNSIGNED PRIMARY KEY,
  Name        VARCHAR(50) NOT NULL,
  Category    VARCHAR(50) NOT NULL,
  Difficulty  VARCHAR(20) NOT NULL
);

CREATE TABLE IF NOT EXISTS game_session (
  SessionID         INT AUTO_INCREMENT PRIMARY KEY,
  ChildID           INT NOT NULL,
  GameID            TINYINT UNSIGNED NOT NULL,
  PlayDate          DATETIME NOT NULL,
  CorrectAnswers    SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  IncorrectAnswers  SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_session_child FOREIGN KEY (ChildID) REFERENCES child(ChildID) ON DELETE CASCADE,
  CONSTRAINT fk_session_game  FOREIGN KEY (GameID)  REFERENCES game(GameID),
  INDEX idx_session_child_game (ChildID, GameID, PlayDate)
);

CREATE TABLE IF NOT EXISTS therapist_comment (
  CommentID    INT AUTO_INCREMENT PRIMARY KEY,
  ChildID      INT NOT NULL,
  TherapistID  INT,
  Comment      TEXT NOT NULL,
  CreatedAt    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comment_child     FOREIGN KEY (ChildID)     REFERENCES child(ChildID) ON DELETE CASCADE,
  CONSTRAINT fk_comment_therapist FOREIGN KEY (TherapistID) REFERENCES therapist(id) ON DELETE SET NULL,
  INDEX idx_comment_child (ChildID, CreatedAt)
);

-- One AI insight per child and language. Parents only see it after a therapist approves it.
CREATE TABLE IF NOT EXISTS ai_insight (
  InsightID   INT AUTO_INCREMENT PRIMARY KEY,
  ChildID     INT NOT NULL,
  Language    ENUM('en', 'ar') NOT NULL,
  Insights    JSON NOT NULL,
  Source      ENUM('ai', 'rules') NOT NULL DEFAULT 'ai',  -- rules = written from the numbers when no AI provider is available
  IsApproved  BOOLEAN NOT NULL DEFAULT FALSE,
  ApprovedBy  INT,
  UpdatedAt   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_insight_child_lang UNIQUE (ChildID, Language),
  CONSTRAINT fk_insight_child     FOREIGN KEY (ChildID)    REFERENCES child(ChildID) ON DELETE CASCADE,
  CONSTRAINT fk_insight_therapist FOREIGN KEY (ApprovedBy) REFERENCES therapist(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS appointment (
  AppointmentID  INT AUTO_INCREMENT PRIMARY KEY,
  UserID         INT NOT NULL,
  TherapistID    INT NOT NULL,
  Date           DATE NOT NULL,
  Time           TIME NOT NULL,
  Notes          VARCHAR(1000),
  Status         ENUM('upcoming', 'completed') NOT NULL DEFAULT 'upcoming',
  CreatedAt      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_appointment_slot UNIQUE (TherapistID, Date, Time),
  CONSTRAINT fk_appt_user      FOREIGN KEY (UserID)      REFERENCES users(UserID) ON DELETE CASCADE,
  CONSTRAINT fk_appt_therapist FOREIGN KEY (TherapistID) REFERENCES therapist(id) ON DELETE CASCADE,
  INDEX idx_appt_user (UserID, Date)
);

INSERT INTO game (GameID, Name, Category, Difficulty) VALUES
  (1, 'Daily Routines',   'Routine',  'Easy'),
  (2, 'Emotion Explorer', 'Emotions', 'Easy'),
  (3, 'Memory Match',     'Patterns', 'Medium'),
  (4, 'Sound Safari',     'Sounds',   'Medium')
ON DUPLICATE KEY UPDATE Name = VALUES(Name);
