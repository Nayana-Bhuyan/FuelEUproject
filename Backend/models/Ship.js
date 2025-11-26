import { getDatabase } from '../config/database.js';

class Ship {
  static findByShipAndYear(shipId, year) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM ships WHERE shipId = ? AND year = ?');
    const row = stmt.get(shipId, year);
    return row || null;
  }

  static findByIdsAndYear(shipIds, year) {
    const db = getDatabase();
    if (!shipIds || shipIds.length === 0) {
      return [];
    }
    // Ensure shipIds is an array of strings/values
    const validShipIds = Array.isArray(shipIds) ? shipIds.filter(id => id != null) : [];
    if (validShipIds.length === 0) {
      return [];
    }
    const placeholders = validShipIds.map(() => '?').join(',');
    const query = `SELECT * FROM ships WHERE shipId IN (${placeholders}) AND year = ?`;
    const stmt = db.prepare(query);
    // Build parameters array and use spread operator to pass as individual arguments
    const params = [...validShipIds, year];
    const rows = stmt.all(...params);
    return rows;
  }

  static createOrUpdate(shipId, year, adjustedCB) {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO ships (shipId, year, adjustedCB)
      VALUES (?, ?, ?)
      ON CONFLICT(shipId, year) DO UPDATE SET adjustedCB = excluded.adjustedCB
    `);
    stmt.run(shipId, year, adjustedCB);
    return this.findByShipAndYear(shipId, year);
  }

  static findAllByYear(year) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM ships WHERE year = ?');
    return stmt.all(year);
  }
}

export default Ship;

