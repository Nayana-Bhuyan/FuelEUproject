import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create data directory if it doesn't exist
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'fuel_eu.db');

// Create database connection
let db;
try {
  db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  console.log('Connected to SQLite database');
} catch (err) {
  console.error('Error opening database:', err.message);
  throw err;
}

// Export function to get database instance
export const getDatabase = () => {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
};

// Initialize database schema
export const initDatabase = async () => {
  try {
    // Create routes table if it doesn't exist
    db.exec(`
      CREATE TABLE IF NOT EXISTS routes (
        routeId TEXT PRIMARY KEY,
        vesselType TEXT NOT NULL,
        fuelType TEXT NOT NULL,
        year INTEGER NOT NULL,
        ghgIntensity REAL NOT NULL,
        fuelConsumption REAL NOT NULL,
        distance REAL NOT NULL,
        totalEmissions REAL NOT NULL,
        isBaseline INTEGER NOT NULL DEFAULT 0 CHECK(isBaseline IN (0, 1))
      )
    `);

    // Create indexes for better query performance
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_routes_vesselType ON routes(vesselType);
      CREATE INDEX IF NOT EXISTS idx_routes_fuelType ON routes(fuelType);
      CREATE INDEX IF NOT EXISTS idx_routes_year ON routes(year);
      CREATE INDEX IF NOT EXISTS idx_routes_isBaseline ON routes(isBaseline);
    `);

    // Create ships table for compliance tracking
    db.exec(`
      CREATE TABLE IF NOT EXISTS ships (
        shipId TEXT NOT NULL,
        year INTEGER NOT NULL,
        adjustedCB REAL NOT NULL DEFAULT 0,
        PRIMARY KEY (shipId, year)
      )
    `);

    // Create compliance table (CB snapshots per ship and year)
    db.exec(`
      CREATE TABLE IF NOT EXISTS compliance (
        shipId TEXT NOT NULL,
        year INTEGER NOT NULL,
        cb_before REAL NOT NULL DEFAULT 0,
        cb_after REAL NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (shipId, year)
      )
    `);

    // Create banking_records table
    db.exec(`
      CREATE TABLE IF NOT EXISTS banking_records (
        recordId TEXT PRIMARY KEY,
        shipId TEXT NOT NULL,
        year INTEGER NOT NULL,
        banked REAL NOT NULL DEFAULT 0,
        applied REAL NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create pools table
    db.exec(`
      CREATE TABLE IF NOT EXISTS pools (
        poolId TEXT PRIMARY KEY,
        year INTEGER NOT NULL,
        members TEXT NOT NULL,
        poolSum REAL NOT NULL,
        before TEXT NOT NULL,
        after TEXT NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_ships_year ON ships(year);
      CREATE INDEX IF NOT EXISTS idx_compliance_ship_year ON compliance(shipId, year);
      CREATE INDEX IF NOT EXISTS idx_banking_ship_year ON banking_records(shipId, year);
      CREATE INDEX IF NOT EXISTS idx_pools_year ON pools(year);
    `);

    // Check if routes table is empty and seed with sample data
    const count = db.prepare('SELECT COUNT(*) as count FROM routes').get();
    if (count.count === 0) {
      seedDatabase();
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

// Seed database with sample data
const seedDatabase = () => {
  const sampleRoutes = [
    {
      routeId: 'RT-001',
      vesselType: 'Container',
      fuelType: 'HFO',
      year: 2024,
      ghgIntensity: 91.20,
      fuelConsumption: 1500,
      distance: 8500,
      totalEmissions: 4725,
      isBaseline: 1
    },
    {
      routeId: 'RT-002',
      vesselType: 'Bulk Carrier',
      fuelType: 'VLSFO',
      year: 2024,
      ghgIntensity: 88.50,
      fuelConsumption: 1200,
      distance: 7200,
      totalEmissions: 3780,
      isBaseline: 0
    },
    {
      routeId: 'RT-003',
      vesselType: 'Tanker',
      fuelType: 'LNG',
      year: 2024,
      ghgIntensity: 75.30,
      fuelConsumption: 980,
      distance: 6800,
      totalEmissions: 2940,
      isBaseline: 0
    }
  ];

  const insert = db.prepare(`
    INSERT INTO routes (
      routeId, vesselType, fuelType, year, ghgIntensity,
      fuelConsumption, distance, totalEmissions, isBaseline
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((routes) => {
    for (const route of routes) {
      insert.run(
        route.routeId,
        route.vesselType,
        route.fuelType,
        route.year,
        route.ghgIntensity,
        route.fuelConsumption,
        route.distance,
        route.totalEmissions,
        route.isBaseline
      );
    }
  });

  insertMany(sampleRoutes);
  console.log('Database seeded with sample data');
};

export default db;
