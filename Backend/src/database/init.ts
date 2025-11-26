import db from './db';

// Initialize with some sample data (optional)
const sampleData = [
  { year: 2024, cb_before: 100, cb_after: 100, banked: 0, applied: 0 },
  { year: 2025, cb_before: -50, cb_after: -50, banked: 0, applied: 0 },
];

const stmt = db.prepare(`
  INSERT OR IGNORE INTO compliance (year, cb_before, cb_after, banked, applied)
  VALUES (?, ?, ?, ?, ?)
`);

const insertMany = db.transaction((data: typeof sampleData) => {
  for (const row of data) {
    stmt.run(row.year, row.cb_before, row.cb_after, row.banked, row.applied);
  }
});

insertMany(sampleData);

console.log('Database initialized with sample data');
db.close();

