import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../database/fuel_eu.db');
const DB_DIR = path.dirname(DB_PATH);

// Ensure database directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Create compliance table if it doesn't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS compliance (
    year INTEGER PRIMARY KEY,
    cb_before REAL NOT NULL DEFAULT 0,
    cb_after REAL NOT NULL DEFAULT 0,
    banked REAL NOT NULL DEFAULT 0,
    applied REAL NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create trigger to update updated_at timestamp
db.exec(`
  CREATE TRIGGER IF NOT EXISTS update_compliance_timestamp 
  AFTER UPDATE ON compliance
  BEGIN
    UPDATE compliance SET updated_at = CURRENT_TIMESTAMP WHERE year = NEW.year;
  END
`);

export default db;

