-- All CREATE TABLE statements should come first
-- (User, Child, Game, GameSession, Progress, MakeAppointment, therapists, appointments)

CREATE TABLE IF NOT EXISTS User (
UserID INT AUTO_INCREMENT PRIMARY KEY,
Name VARCHAR(100),
Email VARCHAR(100) UNIQUE,
Password VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS Child (
ChildID INT AUTO_INCREMENT PRIMARY KEY,
Name VARCHAR(100),
Age INT,
Gender VARCHAR(10),
AutismLevel VARCHAR(50),
ProfileImage TEXT,
UserID INT,
FOREIGN KEY (UserID) REFERENCES User(UserID) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Game (
GameID INT PRIMARY KEY,
Difficulty VARCHAR(50),
Category VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS GameSession (
SessionID INT AUTO_INCREMENT PRIMARY KEY,
ChildID INT,
GameID INT,
PlayDate DATETIME,
CorrectAnswers INT,
IncorrectAnswers INT,
FOREIGN KEY (ChildID) REFERENCES Child(ChildID) ON DELETE CASCADE,
FOREIGN KEY (GameID) REFERENCES Game(GameID) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Progress (
    ProgressID INT AUTO_INCREMENT,
    ChildID INT NOT NULL,
    GameID INT NOT NULL,
    TherapistID INT,
    Score INT,
    Notes TEXT,
    PRIMARY KEY (ProgressID),
    FOREIGN KEY (ChildID) REFERENCES Child(ChildID),
    FOREIGN KEY (GameID) REFERENCES Game(GameID),
    FOREIGN KEY (TherapistID) REFERENCES Therapist(TherapistID) ON DELETE SET NULL
);

CREATE TABLE IF NOT Exists MakeAppointment (
    AppointmentID INT AUTO_INCREMENT,
    UserID INT,
    TherapistID INT,
    Day DATE,
    Time TIME,
    Notes TEXT,
    PRIMARY KEY (AppointmentID),
    FOREIGN KEY (UserID) REFERENCES User(UserID) ON DELETE CASCADE,
    FOREIGN KEY (TherapistID) REFERENCES Therapist(TherapistID) ON DELETE CASCADE
);

-- Ensure Gender column exists in Child table
ALTER TABLE Child ADD COLUMN Gender VARCHAR(10);

-- Ensure required games exist
INSERT INTO game (GameID, Difficulty, Category) VALUES (1, 'Easy', 'Routine')
  ON DUPLICATE KEY UPDATE GameID=GameID;
INSERT INTO game (GameID, Difficulty, Category) VALUES (2, 'Easy', 'Emotions')
  ON DUPLICATE KEY UPDATE GameID=GameID;
INSERT INTO game (GameID, Difficulty, Category) VALUES (3, 'Medium', 'Patterns')
  ON DUPLICATE KEY UPDATE GameID=GameID;
INSERT INTO game (GameID, Difficulty, Category) VALUES (4, 'Medium', 'Sounds')
  ON DUPLICATE KEY UPDATE GameID=GameID;
-- ALTER TABLE therapist
-- ADD COLUMN username VARCHAR(100) NOT NULL UNIQUE,
-- ADD COLUMN password VARCHAR(255) NOT NULL;


ALTER TABLE Progress
ADD COLUMN Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP;

-- ALTER TABLE Therapist ADD COLUMN specialty VARCHAR(100);
-- ALTER TABLE Therapist ADD COLUMN experience VARCHAR(255);

-- Create therapists table (MySQL compatible)
CREATE TABLE IF NOT EXISTS therapists (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    username VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    specialty VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    qualification TEXT,
    availability JSON DEFAULT '{
        "monday": {"start": "09:00", "end": "17:00"},
        "tuesday": {"start": "09:00", "end": "17:00"},
        "wednesday": {"start": "09:00", "end": "17:00"},
        "thursday": {"start": "09:00", "end": "17:00"},
        "friday": {"start": "09:00", "end": "17:00"}
    }',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Appointments table with NO foreign key constraints for testing/maximum compatibility
CREATE TABLE IF NOT EXISTS appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    parent_id INT,
    therapist_id INT,
    date DATE NOT NULL,
    time TIME NOT NULL,
    status VARCHAR(20) DEFAULT 'upcoming',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    -- No FOREIGN KEY constraints
);

-- Remove any existing foreign key constraints (if present)
-- You may need to run these manually if constraint names differ
-- ALTER TABLE appointments DROP FOREIGN KEY appointments_ibfk_1;
-- ALTER TABLE appointments DROP FOREIGN KEY appointments_ibfk_2;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_appointments_parent_id ON appointments(parent_id);
CREATE INDEX IF NOT EXISTS idx_appointments_therapist_id ON appointments(therapist_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);

-- Triggers for updated_at
DELIMITER $$
CREATE TRIGGER IF NOT EXISTS update_appointments_updated_at
BEFORE UPDATE ON appointments
FOR EACH ROW
BEGIN
    SET NEW.updated_at = CURRENT_TIMESTAMP;
END$$
DELIMITER ;

-- Then, after all tables are created, add the triggers

DELIMITER $$

CREATE TRIGGER update_therapists_updated_at
BEFORE UPDATE ON therapists
FOR EACH ROW
BEGIN
    SET NEW.updated_at = CURRENT_TIMESTAMP;
END$$

DELIMITER ;