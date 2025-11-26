import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'fuel_eu.db');
const db: Database.Database = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Initialize database schema
export const initDatabase = () => {
  try {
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

    // Create ships table
    db.exec(`
      CREATE TABLE IF NOT EXISTS ships (
        shipId TEXT NOT NULL,
        year INTEGER NOT NULL,
        adjustedCB REAL NOT NULL,
        PRIMARY KEY (shipId, year)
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

    // Seed routes table if empty
    const routeCount = db.prepare('SELECT COUNT(*) as count FROM routes').get() as { count: number };
    if (routeCount.count === 0) {
      seedRoutes();
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

// Seed routes with initial data
const seedRoutes = () => {
  type RouteData = {
    routeId: string;
    vesselType: string;
    fuelType: string;
    year: number;
    ghgIntensity: number;
    fuelConsumption: number;
    distance: number;
    totalEmissions: number;
    isBaseline: number;
  };

  const routes: RouteData[] = [
    {
      routeId: 'R001',
      vesselType: 'Container',
      fuelType: 'HFO',
      year: 2024,
      ghgIntensity: 91.0,
      fuelConsumption: 5000,
      distance: 12000,
      totalEmissions: 4500,
      isBaseline: 1 // Set R001 as baseline
    },
    {
      routeId: 'R002',
      vesselType: 'BulkCarrier',
      fuelType: 'LNG',
      year: 2024,
      ghgIntensity: 88.0,
      fuelConsumption: 4800,
      distance: 11500,
      totalEmissions: 4200,
      isBaseline: 0
    },
    {
      routeId: 'R003',
      vesselType: 'Tanker',
      fuelType: 'MGO',
      year: 2024,
      ghgIntensity: 93.5,
      fuelConsumption: 5100,
      distance: 12500,
      totalEmissions: 4700,
      isBaseline: 0
    },
    {
      routeId: 'R004',
      vesselType: 'RoRo',
      fuelType: 'HFO',
      year: 2025,
      ghgIntensity: 89.2,
      fuelConsumption: 4900,
      distance: 11800,
      totalEmissions: 4300,
      isBaseline: 0
    },
    {
      routeId: 'R005',
      vesselType: 'Container',
      fuelType: 'LNG',
      year: 2025,
      ghgIntensity: 90.5,
      fuelConsumption: 4950,
      distance: 11900,
      totalEmissions: 4400,
      isBaseline: 0
    }
  ];

  const insert = db.prepare(`
    INSERT INTO routes (
      routeId, vesselType, fuelType, year, ghgIntensity,
      fuelConsumption, distance, totalEmissions, isBaseline
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((routesData: RouteData[]) => {
    for (const route of routesData) {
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

  insertMany(routes);
  console.log(`Seeded ${routes.length} routes into database`);
};

export default db;

