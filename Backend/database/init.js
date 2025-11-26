import { getDatabase } from '../config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = getDatabase();

// Create database directory if it doesn't exist
const dbDir = path.dirname(process.env.DB_PATH || path.join(__dirname, 'fuel_eu.db'));
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Create routes table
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
    isBaseline INTEGER DEFAULT 0 CHECK(isBaseline IN (0, 1))
  )
`);

// Create indexes for better query performance
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_vesselType ON routes(vesselType);
  CREATE INDEX IF NOT EXISTS idx_fuelType ON routes(fuelType);
  CREATE INDEX IF NOT EXISTS idx_year ON routes(year);
  CREATE INDEX IF NOT EXISTS idx_isBaseline ON routes(isBaseline);
`);

// Insert sample data if table is empty
const count = db.prepare('SELECT COUNT(*) as count FROM routes').get();
if (count.count === 0) {
  const insert = db.prepare(`
    INSERT INTO routes (routeId, vesselType, fuelType, year, ghgIntensity, fuelConsumption, distance, totalEmissions, isBaseline)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleRoutes = [
    ['RT-001', 'Container', 'HFO', 2024, 91.20, 1500, 8500, 4725, 1],
    ['RT-002', 'Bulk Carrier', 'VLSFO', 2024, 88.50, 1200, 7200, 3780, 0],
    ['RT-003', 'Tanker', 'LNG', 2024, 75.30, 980, 6800, 2940, 0],
    ['RT-004', 'Container', 'VLSFO', 2023, 87.80, 1400, 8200, 4200, 0],
    ['RT-005', 'Bulk Carrier', 'HFO', 2023, 90.10, 1300, 7500, 4100, 0],
  ];

  const insertMany = db.transaction((routes) => {
    for (const route of routes) {
      insert.run(...route);
    }
  });

  insertMany(sampleRoutes);
  console.log('Sample routes inserted successfully');
}

console.log('Database initialized successfully');
db.close();

