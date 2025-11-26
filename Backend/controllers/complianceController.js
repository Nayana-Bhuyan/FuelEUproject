import * as complianceService from '../services/complianceService.js';
import Ship from '../models/Ship.js';
import BankingRecord from '../models/BankingRecord.js';

/**
 * GET /compliance/cb?shipId&year
 * Compute and store CB snapshot
 */
export const computeCB = async (req, res, next) => {
  try {
    const { shipId, year } = req.query;

    if (!shipId || !year) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'shipId and year query parameters are required'
      });
    }

    const yearNum = parseInt(year, 10);
    if (isNaN(yearNum)) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'year must be a valid number'
      });
    }

    // For now, we'll use the ship's current adjustedCB as the CB value
    // In a real system, this would compute CB from route data
    const ship = Ship.findByShipAndYear(shipId, yearNum);
    const cbValue = ship ? ship.adjustedCB : 0;

    const compliance = complianceService.computeAndStoreCB(shipId, yearNum, cbValue);
    
    // Get banking summary to include banked and applied amounts
    const bankingSummary = BankingRecord.getTotalBanked(shipId, yearNum);

    // Return full ComplianceData structure
    const complianceData = {
      year: yearNum,
      cb_before: compliance.cb_before,
      cb_after: compliance.cb_after,
      banked: bankingSummary.totalBanked,
      applied: bankingSummary.totalApplied
    };

    res.json({
      success: true,
      data: complianceData,
      error: null
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /compliance/adjusted-cb?year=YYYY or ?shipId=XXX&year=YYYY
 * Return CB after bank applications
 * If only year is provided, returns all ships for that year
 */
export const getAdjustedCB = async (req, res, next) => {
  try {
    const { shipId, year } = req.query;

    if (!year) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'year query parameter is required'
      });
    }

    const yearNum = parseInt(year, 10);
    if (isNaN(yearNum)) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'year must be a valid number'
      });
    }

    const result = complianceService.getAdjustedCB(shipId, yearNum);

    res.json({
      success: true,
      data: result,
      error: null
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        data: null,
        error: error.message
      });
    }
    next(error);
  }
};

