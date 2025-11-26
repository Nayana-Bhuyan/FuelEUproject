import { getDatabase } from '../config/database.js';

class Compliance {
  static findByShipAndYear(shipId, year) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM compliance WHERE shipId = ? AND year = ?');
    const row = stmt.get(shipId, year);
    return row || null;
  }

  static createOrUpdate(shipId, year, cb_before, cb_after) {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO compliance (shipId, year, cb_before, cb_after)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(shipId, year) DO UPDATE SET
        cb_before = excluded.cb_before,
        cb_after = excluded.cb_after,
        updated_at = CURRENT_TIMESTAMP
    `);
    stmt.run(shipId, year, cb_before, cb_after);
    return this.findByShipAndYear(shipId, year);
  }

  static ensureExists(shipId, year) {
    let record = this.findByShipAndYear(shipId, year);
    if (!record) {
      record = this.createOrUpdate(shipId, year, 0, 0);
    }
    return record;
  }
}

export default Compliance;

