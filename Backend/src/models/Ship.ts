import db from '../config/database';

export interface ShipData {
  shipId: string;
  year: number;
  adjustedCB: number;
}

export class Ship {
  shipId: string;
  year: number;
  adjustedCB: number;

  constructor(data: ShipData) {
    this.shipId = data.shipId;
    this.year = data.year;
    this.adjustedCB = data.adjustedCB;
  }

  // Get all ships for a specific year
  static findByYear(year: number): Ship[] {
    try {
      const rows = db.prepare('SELECT * FROM ships WHERE year = ?').all(year) as ShipData[];
      return rows.map(row => new Ship(row));
    } catch (error) {
      throw new Error(`Error fetching ships: ${error.message}`);
    }
  }

  // Get specific ships by IDs and year
  static findByIdsAndYear(shipIds: string[], year: number): Ship[] {
    try {
      const placeholders = shipIds.map(() => '?').join(',');
      const query = `SELECT * FROM ships WHERE shipId IN (${placeholders}) AND year = ?`;
      const rows = db.prepare(query).all(...shipIds, year) as ShipData[];
      return rows.map(row => new Ship(row));
    } catch (error) {
      throw new Error(`Error fetching ships: ${error.message}`);
    }
  }

  // Create or update a ship
  static createOrUpdate(data: ShipData): Ship {
    try {
      db.prepare(`
        INSERT INTO ships (shipId, year, adjustedCB)
        VALUES (?, ?, ?)
        ON CONFLICT(shipId, year) DO UPDATE SET adjustedCB = excluded.adjustedCB
      `).run(data.shipId, data.year, data.adjustedCB);
      return new Ship(data);
    } catch (error) {
      throw new Error(`Error saving ship: ${error.message}`);
    }
  }

  // Convert to plain object
  toJSON(): ShipData {
    return {
      shipId: this.shipId,
      year: this.year,
      adjustedCB: this.adjustedCB
    };
  }
}

