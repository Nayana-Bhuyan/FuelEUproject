import db from '../config/database';

export interface ShipCB {
  shipId: string;
  adjustedCB_before?: number;
  adjustedCB_after?: number;
}

export interface PoolData {
  poolId: string;
  year: number;
  members: string[];
  poolSum: number;
  before: ShipCB[];
  after: ShipCB[];
}

export class Pool {
  poolId: string;
  year: number;
  members: string[];
  poolSum: number;
  before: ShipCB[];
  after: ShipCB[];

  constructor(data: PoolData) {
    this.poolId = data.poolId;
    this.year = data.year;
    this.members = data.members;
    this.poolSum = data.poolSum;
    this.before = data.before;
    this.after = data.after;
  }

  // Save pool to database
  save(): Pool {
    try {
      db.prepare(`
        INSERT INTO pools (poolId, year, members, poolSum, before, after)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        this.poolId,
        this.year,
        JSON.stringify(this.members),
        this.poolSum,
        JSON.stringify(this.before),
        JSON.stringify(this.after)
      );
      return this;
    } catch (error) {
      throw new Error(`Error saving pool: ${error.message}`);
    }
  }

  // Get pool by ID
  static findById(poolId: string): Pool | null {
    try {
      const row = db.prepare('SELECT * FROM pools WHERE poolId = ?').get(poolId) as any;
      if (!row) return null;
      
      return new Pool({
        poolId: row.poolId,
        year: row.year,
        members: JSON.parse(row.members),
        poolSum: row.poolSum,
        before: JSON.parse(row.before),
        after: JSON.parse(row.after)
      });
    } catch (error) {
      throw new Error(`Error fetching pool: ${error.message}`);
    }
  }

  // Get all pools for a year
  static findByYear(year: number): Pool[] {
    try {
      const rows = db.prepare('SELECT * FROM pools WHERE year = ?').all(year) as any[];
      return rows.map(row => new Pool({
        poolId: row.poolId,
        year: row.year,
        members: JSON.parse(row.members),
        poolSum: row.poolSum,
        before: JSON.parse(row.before),
        after: JSON.parse(row.after)
      }));
    } catch (error) {
      throw new Error(`Error fetching pools: ${error.message}`);
    }
  }

  // Convert to plain object
  toJSON(): PoolData {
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

