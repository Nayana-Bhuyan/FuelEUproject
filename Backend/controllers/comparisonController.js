import { getComparisonData } from '../services/comparisonService.js';

/**
 * GET /routes/comparison
 * Returns baseline route and all comparison routes with computed metrics
 */
export const getRoutesComparison = async (req, res) => {
  try {
    console.log('Fetching routes comparison data...');
    const data = await getComparisonData();
    console.log(`Successfully retrieved ${data.comparisons.length} comparison routes`);

    res.status(200).json({
      success: true,
      baseline: data.baseline,
      comparisons: data.comparisons
    });
  } catch (error) {
    // Handle specific error cases
    if (error.message === 'No baseline route found') {
      return res.status(400).json({
        success: false,
        error: 'No baseline route set. Please set a baseline route before comparing.',
        message: error.message
      });
    }

    // Handle calculation errors
    if (error.message.includes('intensity') || error.message.includes('zero')) {
      return res.status(500).json({
        success: false,
        error: 'Calculation error',
        message: error.message
      });
    }

    // Generic server error
    console.error('Error in getRoutesComparison:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'An error occurred while processing the comparison request'
    });
  }
};

