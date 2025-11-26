import * as poolingService from '../services/poolingService.js';

/**
 * POST /pools
 * Create a pool with validation and greedy allocation
 */
export const createPool = async (req, res, next) => {
  try {
    const { year, members } = req.body;

    if (!year || !members) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'year and members are required'
      });
    }

    if (!Array.isArray(members) || members.length === 0) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'members must be a non-empty array'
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

    const pool = poolingService.createPool(yearNum, members);

    // Return cb_after per member
    const cbAfter = pool.after.map(item => ({
      shipId: item.shipId,
      cb_after: item.adjustedCB_after
    }));

    res.status(201).json({
      success: true,
      data: {
        ...pool,
        cb_after: cbAfter
      },
      error: null
    });
  } catch (error) {
    if (error.message.includes('Missing ships')) {
      return res.status(404).json({
        success: false,
        data: null,
        error: error.message
      });
    }

    if (error.message.includes('Invalid poolSum') || error.message.includes('Rule violation')) {
      return res.status(400).json({
        success: false,
        data: null,
        error: error.message
      });
    }

    next(error);
  }
};

