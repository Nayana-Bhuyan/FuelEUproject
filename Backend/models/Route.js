import { getDatabase } from '../config/database.js';

class Route {
  static findAll(filters = {}) {
    const db = getDatabase();
    let query = 'SELECT * FROM routes WHERE 1=1';
    const params = [];

    if (filters.vesselType) {
      query += ' AND vesselType = ?';
      params.push(filters.vesselType);
    }

    if (filters.fuelType) {
      query += ' AND fuelType = ?';
      params.push(filters.fuelType);
    }

    if (filters.year) {
      query += ' AND year = ?';
      params.push(parseInt(filters.year));
    }

    query += ' ORDER BY routeId';

    const stmt = db.prepare(query);
    const routes = stmt.all(...params);
    
    return routes.map(route => ({
      ...route,
      isBaseline: route.isBaseline === 1
    }));
  }

  static findById(routeId) {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM routes WHERE routeId = ?');
    const route = stmt.get(routeId);
    
    if (route) {
      return {
        ...route,
        isBaseline: route.isBaseline === 1
      };
    }
    return null;
  }

  static setAsBaseline(routeId) {
    const db = getDatabase();
    
    return db.transaction(() => {
      // Check if route exists
      const route = Route.findById(routeId);
      if (!route) {
        return null;
      }

      // Unset all existing baselines
      db.prepare('UPDATE routes SET isBaseline = 0 WHERE isBaseline = 1').run();

      // Set new baseline
      const update = db.prepare('UPDATE routes SET isBaseline = 1 WHERE routeId = ?');
      update.run(routeId);

      // Return updated route
      return Route.findById(routeId);
    })();
  }

  static create(routeData) {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO routes (routeId, vesselType, fuelType, year, ghgIntensity, fuelConsumption, distance, totalEmissions, isBaseline)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const isBaseline = routeData.isBaseline ? 1 : 0;
    stmt.run(
      routeData.routeId,
      routeData.vesselType,
      routeData.fuelType,
      routeData.year,
      routeData.ghgIntensity,
      routeData.fuelConsumption,
      routeData.distance,
      routeData.totalEmissions,
      isBaseline
    );

    return Route.findById(routeData.routeId);
  }

  static findBaseline() {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM routes WHERE isBaseline = 1 LIMIT 1');
    const route = stmt.get();
    
    if (route) {
      return {
        ...route,
        isBaseline: route.isBaseline === 1
      };
    }
    return null;
  }

  static findComparisons() {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM routes WHERE isBaseline = 0 ORDER BY routeId');
    const routes = stmt.all();
    
    return routes.map(route => ({
      ...route,
      isBaseline: route.isBaseline === 1
    }));
  }
}

export default Route;
