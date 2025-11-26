import { Ship, ShipData } from '../models/Ship';
import { Pool, ShipCB } from '../models/Pool';
import { v4 as uuidv4 } from 'uuid';

export interface CreatePoolRequest {
  year: number;
  members: string[];
}

export interface CreatePoolResult {
  poolId: string;
  year: number;
  poolSum: number;
  before: ShipCB[];
  after: ShipCB[];
}

export class PoolingService {
  /**
   * Create a pool with redistribution logic
   */
  static createPool(request: CreatePoolRequest): CreatePoolResult {
    const { year, members } = request;

    // Fetch all members' adjustedCB_before
    const ships = Ship.findByIdsAndYear(members, year);

    // Validate all ships exist
    if (ships.length !== members.length) {
      const foundIds = ships.map(s => s.shipId);
      const missingIds = members.filter(id => !foundIds.includes(id));
      throw new Error(`Missing ships: ${missingIds.join(', ')}`);
    }

    // Build before array
    const before: ShipCB[] = ships.map(ship => ({
      shipId: ship.shipId,
      adjustedCB_before: ship.adjustedCB
    }));

    // Calculate poolSum
    const poolSum = ships.reduce((sum, ship) => sum + ship.adjustedCB, 0);

    // Validation: poolSum must be >= 0
    if (poolSum < 0) {
      throw new Error(`Invalid poolSum: ${poolSum}. Pool sum must be >= 0`);
    }

    // Perform redistribution
    const after = this.redistribute(ships, poolSum);

    // Validate redistribution results
    this.validateRedistribution(before, after);

    // Update ships in database with new adjustedCB values
    after.forEach((item) => {
      Ship.createOrUpdate({
        shipId: item.shipId,
        year: year,
        adjustedCB: item.adjustedCB_after!
      });
    });

    return {
      poolId: uuidv4(),
      year,
      poolSum,
      before,
      after
    };
  }

  /**
   * Redistribution algorithm
   * - Balance deficits first using surplus
   * - Reduce surplus until deficits are zeroed
   * - Remaining surplus distributed proportionally or left unchanged
   */
  private static redistribute(ships: Ship[], poolSum: number): ShipCB[] {
    // Separate ships into deficits and surpluses
    const deficits: Ship[] = ships.filter(s => s.adjustedCB < 0);
    const surpluses: Ship[] = ships.filter(s => s.adjustedCB > 0);

    // Initialize after array with current values
    const after: ShipCB[] = ships.map(ship => ({
      shipId: ship.shipId,
      adjustedCB_after: ship.adjustedCB
    }));

    // If poolSum >= 0, we can balance deficits
    if (poolSum >= 0 && deficits.length > 0 && surpluses.length > 0) {
      const totalDeficit = Math.abs(deficits.reduce((sum, s) => sum + s.adjustedCB, 0));
      const totalSurplus = surpluses.reduce((sum, s) => sum + s.adjustedCB, 0);
      const amountToBalance = Math.min(totalDeficit, totalSurplus);

      // Balance deficits: bring deficit ships closer to zero
      // and reduce surplus ships proportionally
      for (const deficitShip of deficits) {
        const deficitAmount = Math.abs(deficitShip.adjustedCB);
        const proportion = deficitAmount / totalDeficit;
        const amountToUse = amountToBalance * proportion;

        const deficitIndex = after.findIndex(a => a.shipId === deficitShip.shipId);
        if (deficitIndex !== -1) {
          after[deficitIndex].adjustedCB_after = deficitShip.adjustedCB + amountToUse;
        }
      }

      // Reduce surplus ships proportionally
      for (const surplusShip of surpluses) {
        const proportion = surplusShip.adjustedCB / totalSurplus;
        const reduction = amountToBalance * proportion;

        const surplusIndex = after.findIndex(a => a.shipId === surplusShip.shipId);
        if (surplusIndex !== -1) {
          after[surplusIndex].adjustedCB_after = surplusShip.adjustedCB - reduction;
        }
      }

      // Distribute remaining surplus proportionally (if any)
      const remainingSurplus = totalSurplus - amountToBalance;
      if (remainingSurplus > 0 && surpluses.length > 0) {
        for (const surplusShip of surpluses) {
          const proportion = surplusShip.adjustedCB / totalSurplus;
          const additionalAmount = remainingSurplus * proportion;

          const surplusIndex = after.findIndex(a => a.shipId === surplusShip.shipId);
          if (surplusIndex !== -1) {
            const currentValue = after[surplusIndex].adjustedCB_after || surplusShip.adjustedCB;
            after[surplusIndex].adjustedCB_after = currentValue + additionalAmount;
          }
        }
      }
    }

    return after;
  }

  /**
   * Validate redistribution results
   * - Deficit ships cannot exit worse: if adjustedCB_before < 0 → adjustedCB_after >= adjustedCB_before
   * - Surplus ships cannot exit negative: if adjustedCB_before > 0 → adjustedCB_after >= 0
   */
  private static validateRedistribution(before: ShipCB[], after: ShipCB[]): void {
    for (const beforeItem of before) {
      const afterItem = after.find(a => a.shipId === beforeItem.shipId);
      if (!afterItem || afterItem.adjustedCB_after === undefined) {
        throw new Error(`Missing after value for ship ${beforeItem.shipId}`);
      }

      const beforeCB = beforeItem.adjustedCB_before!;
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
}

