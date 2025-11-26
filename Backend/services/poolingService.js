import Ship from '../models/Ship.js';
import Pool from '../models/Pool.js';
import { randomUUID } from 'crypto';

/**
 * Create a pool with greedy allocation algorithm
 * Validates:
 * - ∑ CB ≥ 0
 * - Deficit ship cannot exit worse
 * - Surplus ship cannot exit negative
 */
export const createPool = (year, members) => {
  // Fetch all members' adjustedCB
  const ships = Ship.findByIdsAndYear(members, year);

  // Validate all ships exist
  if (ships.length !== members.length) {
    const foundIds = ships.map(s => s.shipId);
    const missingIds = members.filter(id => !foundIds.includes(id));
    throw new Error(`Missing ships: ${missingIds.join(', ')}`);
  }

  // Build before array
  const before = ships.map(ship => ({
    shipId: ship.shipId,
    adjustedCB_before: ship.adjustedCB
  }));

  // Calculate poolSum
  const poolSum = ships.reduce((sum, ship) => sum + ship.adjustedCB, 0);

  // Validation: poolSum must be >= 0
  if (poolSum < 0) {
    throw new Error(`Invalid poolSum: ${poolSum}. Pool sum must be >= 0`);
  }

  // Perform greedy allocation
  const after = greedyAllocation(ships, poolSum);

  // Validate redistribution results
  validateRedistribution(before, after);

  // Update ships in database with new adjustedCB values
  after.forEach((item) => {
    Ship.createOrUpdate(
      item.shipId,
      year,
      item.adjustedCB_after
    );
  });

  // Create and save pool
  const pool = new Pool({
    poolId: randomUUID(),
    year,
    members,
    poolSum,
    before,
    after
  });
  pool.save();

  return pool.toJSON();
};

/**
 * Greedy allocation algorithm:
 * - Sort members desc by CB
 * - Transfer surplus to deficits
 */
function greedyAllocation(ships, poolSum) {
  // Sort ships descending by CB (surplus first, then deficits)
  const sortedShips = [...ships].sort((a, b) => b.adjustedCB - a.adjustedCB);

  // Initialize after array with current values
  const after = sortedShips.map(ship => ({
    shipId: ship.shipId,
    adjustedCB_after: ship.adjustedCB
  }));

  // Separate into surpluses and deficits
  const surpluses = sortedShips.filter(s => s.adjustedCB > 0);
  const deficits = sortedShips.filter(s => s.adjustedCB < 0);

  // If no deficits or no surpluses, return as-is
  if (deficits.length === 0 || surpluses.length === 0) {
    return after;
  }

  // Greedy allocation: transfer from surpluses to deficits
  let surplusIndex = 0;
  let deficitIndex = 0;

  while (surplusIndex < surpluses.length && deficitIndex < deficits.length) {
    const surplusShip = surpluses[surplusIndex];
    const deficitShip = deficits[deficitIndex];

    const surplusAmount = after.find(a => a.shipId === surplusShip.shipId).adjustedCB_after;
    const deficitAmount = Math.abs(after.find(a => a.shipId === deficitShip.shipId).adjustedCB_after);

    if (surplusAmount <= 0) {
      surplusIndex++;
      continue;
    }

    if (deficitAmount <= 0) {
      deficitIndex++;
      continue;
    }

    // Transfer as much as possible
    const transferAmount = Math.min(surplusAmount, deficitAmount);

    // Update after array
    const surplusAfterIndex = after.findIndex(a => a.shipId === surplusShip.shipId);
    const deficitAfterIndex = after.findIndex(a => a.shipId === deficitShip.shipId);

    after[surplusAfterIndex].adjustedCB_after -= transferAmount;
    after[deficitAfterIndex].adjustedCB_after += transferAmount;

    // Move to next deficit if this one is fully covered
    if (after[deficitAfterIndex].adjustedCB_after >= 0) {
      deficitIndex++;
    }

    // Move to next surplus if this one is exhausted
    if (after[surplusAfterIndex].adjustedCB_after <= 0) {
      surplusIndex++;
    }
  }

  return after;
}

/**
 * Validate redistribution results:
 * - Deficit ship cannot exit worse: if adjustedCB_before < 0 → adjustedCB_after >= adjustedCB_before
 * - Surplus ship cannot exit negative: if adjustedCB_before > 0 → adjustedCB_after >= 0
 */
function validateRedistribution(before, after) {
  for (const beforeItem of before) {
    const afterItem = after.find(a => a.shipId === beforeItem.shipId);
    if (!afterItem || afterItem.adjustedCB_after === undefined) {
      throw new Error(`Missing after value for ship ${beforeItem.shipId}`);
    }

    const beforeCB = beforeItem.adjustedCB_before;
    const afterCB = afterItem.adjustedCB_after;

    // Deficit ships cannot exit worse
    if (beforeCB < 0 && afterCB < beforeCB) {
      throw new Error(
        `Rule violation: Deficit ship ${beforeItem.shipId} cannot exit worse. ` +
        `Before: ${beforeCB}, After: ${afterCB}`
      );
    }

    // Surplus ships cannot exit negative
    if (beforeCB > 0 && afterCB < 0) {
      throw new Error(
        `Rule violation: Surplus ship ${beforeItem.shipId} cannot exit negative. ` +
        `Before: ${beforeCB}, After: ${afterCB}`
      );
    }
  }
}

