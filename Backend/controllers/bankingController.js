import * as bankingService from '../services/bankingService.js';
import Compliance from '../models/Compliance.js';
import BankingRecord from '../models/BankingRecord.js';

/**
 * GET /banking/records?shipId&year
 * Get banking records for a ship and year
 */
export const getBankingRecords = async (req, res, next) => {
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

    const result = bankingService.getBankingRecords(shipId, yearNum);

    res.json({
      success: true,
      data: result,
      error: null
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /banking/bank
 * Bank positive CB
 */
export const bankPositiveCB = async (req, res, next) => {
  try {
    const { shipId, year, amount } = req.body;

    if (!shipId || !year) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'shipId and year are required'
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

    const result = bankingService.bankPositiveCB(shipId, yearNum, amount);
    
    // Get updated compliance and banking data
    const compliance = Compliance.findByShipAndYear(shipId, yearNum);
    const bankingSummary = BankingRecord.getTotalBanked(shipId, yearNum);
    
    // Return full ComplianceData structure
    const complianceData = {
      year: yearNum,
      cb_before: result.cb_before,
      cb_after: result.cb_after,
      banked: bankingSummary.totalBanked,
      applied: bankingSummary.totalApplied
    };

    res.json({
      success: true,
      data: complianceData,
      error: null
    });
  } catch (error) {
    if (error.message.includes('Cannot bank') || error.message.includes('not found')) {
      return res.status(400).json({
        success: false,
        data: null,
        error: error.message
      });
    }
    next(error);
  }
};

/**
 * POST /banking/apply
 * Apply banked surplus
 * Validates amount ≤ available banked
 */
export const applyBankedSurplus = async (req, res, next) => {
  try {
    const { shipId, year, amount } = req.body;

    if (!shipId || !year) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'shipId and year are required'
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

    const result = bankingService.applyBankedSurplus(shipId, yearNum, amount);
    
    // Get updated compliance and banking data
    const compliance = Compliance.findByShipAndYear(shipId, yearNum);
    const bankingSummary = BankingRecord.getTotalBanked(shipId, yearNum);
    
    // Return full ComplianceData structure
    const complianceData = {
      year: yearNum,
      cb_before: result.cb_before,
      cb_after: result.cb_after,
      banked: bankingSummary.totalBanked,
      applied: bankingSummary.totalApplied
    };

    res.json({
      success: true,
      data: complianceData,
      error: null
    });
  } catch (error) {
    if (error.message.includes('Cannot apply') || error.message.includes('not found')) {
      return res.status(400).json({
        success: false,
        data: null,
        error: error.message
      });
    }
    next(error);
  }
};

