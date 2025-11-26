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
 * Initializes if ship doesn't exist, or if ship has 0 CB and route has non-zero calculated CB
 */
const getOrInitializeShipCB = (shipId, year) => {
  let ship = Ship.findByShipAndYear(shipId, year);
  
  // Try to find route (routeId = shipId)
  const route = Route.findById(shipId);
  if (route && route.year === year) {
    const calculatedCB = calculateCBFromRoute(route);
    
    // If ship doesn't exist, initialize it
    if (!ship) {
      Ship.createOrUpdate(shipId, year, calculatedCB);
      ship = Ship.findByShipAndYear(shipId, year);
    }
    // If ship exists but has 0 CB and calculated CB is non-zero, update it
    // This handles the case where ship was created but CB wasn't properly initialized
    else if (ship.adjustedCB === 0 && calculatedCB !== 0) {
      Ship.createOrUpdate(shipId, year, calculatedCB);
      ship = Ship.findByShipAndYear(shipId, year);
    }
  }
  
  return ship;
};

/**
 * Bank positive CB (surplus)
 * Validates that CB is positive before banking
 */
export const bankPositiveCB = (shipId, year, amount) => {
  // Get or initialize ship CB from route data
  const ship = getOrInitializeShipCB(shipId, year);
  
  if (!ship) {
    throw new Error(`Ship ${shipId} not found for year ${year}`);
  }

  if (ship.adjustedCB <= 0) {
    throw new Error('Cannot bank: CB must be positive (surplus required)');
  }

  if (amount && amount > ship.adjustedCB) {
    throw new Error(`Cannot bank: amount (${amount}) exceeds available CB (${ship.adjustedCB})`);
  }

  const bankAmount = amount || ship.adjustedCB;
  
  // Update ship's adjustedCB (reduce by banked amount)
  const newAdjustedCB = ship.adjustedCB - bankAmount;
  Ship.createOrUpdate(shipId, year, newAdjustedCB);

  // Create banking record
  const record = BankingRecord.create(shipId, year, bankAmount, 0);

  // Update compliance cb_after
  const compliance = Compliance.findByShipAndYear(shipId, year);
  if (compliance) {
    Compliance.createOrUpdate(shipId, year, compliance.cb_before, newAdjustedCB);
  }

  return {
    shipId,
    year,
    banked: bankAmount,
    cb_before: ship.adjustedCB,
    cb_after: newAdjustedCB,
    recordId: record.recordId
  };
};

/**
 * Apply banked surplus to offset deficit
 * Validates that amount <= available banked
 */
export const applyBankedSurplus = (shipId, year, amount) => {
  // Get or initialize ship CB from route data
  const ship = getOrInitializeShipCB(shipId, year);
  
  if (!ship) {
    throw new Error(`Ship ${shipId} not found for year ${year}`);
  }

  const bankingSummary = BankingRecord.getTotalBanked(shipId, year);
  
  if (bankingSummary.available <= 0) {
    throw new Error('Cannot apply: No available banked surplus');
  }

  if (amount && amount > bankingSummary.available) {
    throw new Error(`Cannot apply: amount (${amount}) exceeds available banked (${bankingSummary.available})`);
  }

  const applyAmount = amount || Math.min(Math.abs(ship.adjustedCB), bankingSummary.available);
  
  // Update ship's adjustedCB (increase by applied amount)
  const newAdjustedCB = ship.adjustedCB + applyAmount;
  Ship.createOrUpdate(shipId, year, newAdjustedCB);

  // Create banking record for application
  const record = BankingRecord.create(shipId, year, 0, applyAmount);

  // Update compliance cb_after
  const compliance = Compliance.findByShipAndYear(shipId, year);
  if (compliance) {
    Compliance.createOrUpdate(shipId, year, compliance.cb_before, newAdjustedCB);
  }

  return {
    shipId,
    year,
    applied: applyAmount,
    cb_before: ship.adjustedCB,
    cb_after: newAdjustedCB,
    availableBanked: bankingSummary.available - applyAmount,
    recordId: record.recordId
  };
};

/**
 * Get banking records for a ship and year
 */
export const getBankingRecords = (shipId, year) => {
  const records = BankingRecord.findByShipAndYear(shipId, year);
  const summary = BankingRecord.getTotalBanked(shipId, year);
  
  return {
    shipId,
    year,
    records,
    summary
  };
};

