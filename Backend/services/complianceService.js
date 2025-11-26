import Compliance from '../models/Compliance.js';
import Ship from '../models/Ship.js';
import BankingRecord from '../models/BankingRecord.js';
import Route from '../models/Route.js';

// Constants for CB calculation
const TARGET_INTENSITY = 89.3368; // gCO₂e/MJ (2025 target)
const ENERGY_CONVERSION_FACTOR = 41000; // MJ/t

/**
 * Calculate CB from route data
 * Formula:
 *   Energy = fuelConsumption_t × 41,000 MJ/t
 *   CB = (TargetIntensity − ActualIntensity) × Energy
 */
const calculateCBFromRoute = (route) => {
  if (!route || typeof route.fuelConsumption !== 'number' || typeof route.ghgIntensity !== 'number') {
    return 0;
  }
  
  // Energy = fuelConsumption_t × 41,000 MJ/t
  const Energy = route.fuelConsumption * ENERGY_CONVERSION_FACTOR; // MJ
  
  // CB = (TargetIntensity − ActualIntensity) × Energy
  const CB = (TARGET_INTENSITY - route.ghgIntensity) * Energy;
  
  return isNaN(CB) || !isFinite(CB) ? 0 : CB;
};

/**
 * Get or initialize ship CB from route data
 * Only initializes if ship doesn't exist (not if it has 0 CB, as 0 might be valid after banking/pooling)
 */
const getOrInitializeShipCB = (shipId, year) => {
  let ship = Ship.findByShipAndYear(shipId, year);
  
  // If ship doesn't exist, try to calculate from route and initialize
  if (!ship) {
    // Try to find route (routeId = shipId)
    const route = Route.findById(shipId);
    if (route && route.year === year) {
      const calculatedCB = calculateCBFromRoute(route);
      // Initialize ship with calculated CB
      Ship.createOrUpdate(shipId, year, calculatedCB);
      ship = Ship.findByShipAndYear(shipId, year);
    }
  }
  
  return ship;
};

/**
 * Initialize all ships for a year from routes
 * Initializes ships that don't exist, or updates ships with 0 CB if route has non-zero calculated CB
 */
const initializeShipsFromRoutes = (year) => {
  const routes = Route.findAll({ year: year.toString() });
  routes.forEach(route => {
    const calculatedCB = calculateCBFromRoute(route);
    const existingShip = Ship.findByShipAndYear(route.routeId, year);
    
    // Initialize if ship doesn't exist
    if (!existingShip) {
      Ship.createOrUpdate(route.routeId, year, calculatedCB);
    }
    // Update if ship has 0 CB but calculated CB is non-zero
    else if (existingShip.adjustedCB === 0 && calculatedCB !== 0) {
      Ship.createOrUpdate(route.routeId, year, calculatedCB);
    }
  });
};

/**
 * Compute and store CB snapshot for a ship and year
 * This calculates the initial compliance balance (cb_before)
 */
export const computeAndStoreCB = (shipId, year, cbValue) => {
  // If cbValue is 0 or not provided, try to calculate from route
  if (!cbValue || cbValue === 0) {
    const route = Route.findById(shipId);
    if (route && route.year === year) {
      cbValue = calculateCBFromRoute(route);
    }
  }
  
  // Ensure ship exists with the CB value
  Ship.createOrUpdate(shipId, year, cbValue);
  
  // Store CB snapshot in compliance table
  const compliance = Compliance.ensureExists(shipId, year);
  const updated = Compliance.createOrUpdate(shipId, year, cbValue, cbValue);
  
  return updated;
};

/**
 * Get CB after bank applications
 * This returns the adjusted CB which accounts for banking operations
 * If shipId is provided, returns single ship; otherwise returns all ships for the year
 */
export const getAdjustedCB = (shipId, year) => {
  if (shipId) {
    // Get or initialize ship CB from route data
    const ship = getOrInitializeShipCB(shipId, year);
    if (!ship) {
      throw new Error(`Ship ${shipId} not found for year ${year}`);
    }
    
    return {
      shipId,
      year,
      adjustedCB: ship.adjustedCB
    };
  } else {
    // Initialize all ships for the year from routes first
    initializeShipsFromRoutes(year);
    
    // Return all ships for the year
    const ships = Ship.findAllByYear(year);
    return ships.map(ship => ({
      shipId: ship.shipId,
      year: ship.year,
      adjustedCB: ship.adjustedCB
    }));
  }
};

/**
 * Get compliance snapshot
 */
export const getComplianceSnapshot = (shipId, year) => {
  const compliance = Compliance.findByShipAndYear(shipId, year);
  if (!compliance) {
    throw new Error(`Compliance snapshot not found for ship ${shipId} and year ${year}`);
  }
  return compliance;
};

