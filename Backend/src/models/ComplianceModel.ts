import db from '../database/db';
import { ComplianceData } from '../types/compliance';

export class ComplianceModel {
  static getByYear(year: number): ComplianceData | null {
    const stmt = db.prepare('SELECT * FROM compliance WHERE year = ?');
    const row = stmt.get(year) as ComplianceData | undefined;
    return row || null;
  }

  static create(data: ComplianceData): ComplianceData {
    const stmt = db.prepare(`
      INSERT INTO compliance (year, cb_before, cb_after, banked, applied)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(data.year, data.cb_before, data.cb_after, data.banked, data.applied);
    return this.getByYear(data.year)!;
  }

  static update(data: ComplianceData): ComplianceData {
    const stmt = db.prepare(`
      UPDATE compliance 
      SET cb_before = ?, cb_after = ?, banked = ?, applied = ?
      WHERE year = ?
    `);
    stmt.run(data.cb_before, data.cb_after, data.banked, data.applied, data.year);
    return this.getByYear(data.year)!;
  }

  static ensureExists(year: number): ComplianceData {
    let record = this.getByYear(year);
    if (!record) {
      record = this.create({
        year,
        cb_before: 0,
        cb_after: 0,
        banked: 0,
        applied: 0,
      });
    }
    return record;
  }
}

