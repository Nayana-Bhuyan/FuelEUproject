import { getDatabase } from '../config/database.js';
import { randomUUID } from 'crypto';

class Pool {
  constructor(data) {
    this.poolId = data.poolId;
    this.year = data.year;
    this.members = data.members;
    this.poolSum = data.poolSum;
    this.before = data.before;
    this.after = data.after;
  }

  save() {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO pools (poolId, year, members, poolSum, before, after)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      this.poolId,
      this.year,
      JSON.stringify(this.members),
      this.poolSum,
      JSON.stringify(this.before),
      JSON.stringify(this.after)
    );
    return this;
  }

  static findById(poolId) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM pools WHERE poolId = ?');
    const row = stmt.get(poolId);
    if (!row) return null;
    
    return new Pool({
      poolId: row.poolId,
      year: row.year,
      members: JSON.parse(row.members),
      poolSum: row.poolSum,
      before: JSON.parse(row.before),
      after: JSON.parse(row.after)
    });
  }

  static findByYear(year) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM pools WHERE year = ?');
    const rows = stmt.all(year);
    return rows.map(row => new Pool({
      poolId: row.poolId,
      year: row.year,
      members: JSON.parse(row.members),
      poolSum: row.poolSum,
      before: JSON.parse(row.before),
      after: JSON.parse(row.after)
    }));
  }

  toJSON() {
    return {
      poolId: this.poolId,
      year: this.year,
      members: this.members,
      poolSum: this.poolSum,
      before: this.before,
      after: this.after
    };
  }
}

export default Pool;

