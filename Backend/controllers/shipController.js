import Ship from '../models/Ship.js';

/**
 * GET /ships?year
 * Get all ships for a specific year
 */
export const getShips = async (req, res, next) => {
  try {
    const { year } = req.query;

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

    const ships = Ship.findAllByYear(yearNum);

    res.json({
      success: true,
      data: ships,
      error: null
    });
  } catch (error) {
    next(error);
  }
};

