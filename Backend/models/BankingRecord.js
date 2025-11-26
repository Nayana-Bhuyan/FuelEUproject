import { getDatabase } from '../config/database.js';
import { randomUUID } from 'crypto';

class BankingRecord {
  static findByShipAndYear(shipId, year) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM banking_records WHERE shipId = ? AND year = ?');
    const rows = stmt.all(shipId, year);
    return rows;
  }

  static create(shipId, year, banked = 0, applied = 0) {
    const db = getDatabase();
    const recordId = randomUUID();
    const stmt = db.prepare(`
      INSERT INTO banking_records (recordId, shipId, year, banked, applied)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(recordId, shipId, year, banked, applied);
    return this.findById(recordId);
  }

  static findById(recordId) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM banking_records WHERE recordId = ?');
    return stmt.get(recordId);
  }

  static update(recordId, banked, applied) {
    const db = getDatabase();
    const stmt = db.prepare(`
      UPDATE banking_records 
      SET banked = ?, applied = ?, updated_at = CURRENT_TIMESTAMP
      WHERE recordId = ?
    `);
    stmt.run(banked, applied, recordId);
    return this.findById(recordId);
  }

  static getTotalBanked(shipId, year) {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT COALESCE(SUM(banked), 0) as totalBanked,
             COALESCE(SUM(applied), 0) as totalApplied
      FROM banking_records 
      WHERE shipId = ? AND year = ?
    `);
    const result = stmt.get(shipId, year);
    return {
      totalBanked: result.totalBanked || 0,
      totalApplied: result.totalApplied || 0,
      available: (result.totalBanked || 0) - (result.totalApplied || 0)
    };
  }
}

export default BankingRecord;

