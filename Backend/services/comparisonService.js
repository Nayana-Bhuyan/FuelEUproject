import Route from '../models/Route.js';

const COMPLIANCE_THRESHOLD = 89.3368;

/**
 * Calculate percentage difference between comparison and baseline
 * @param {number} comparisonIntensity - GHG intensity of comparison route
 * @param {number} baselineIntensity - GHG intensity of baseline route
 * @returns {number} Percentage difference
 */
export const calculatePercentDiff = (comparisonIntensity, baselineIntensity) => {
  if (!baselineIntensity || baselineIntensity === 0) {
    throw new Error('Baseline intensity cannot be zero');
  }
  return ((comparisonIntensity / baselineIntensity) - 1) * 100;
};

/**
 * Check if route is compliant with Fuel EU regulations
 * @param {number} ghgIntensity - GHG intensity value
 * @returns {boolean} True if compliant (<= threshold)
 */
export const isCompliant = (ghgIntensity) => {
  return ghgIntensity <= COMPLIANCE_THRESHOLD;
};

/**
 * Get comparison data for all routes
 * @returns {Promise<Object>} Comparison data with baseline and comparisons
 * @throws {Error} If no baseline route exists
 */
export const getComparisonData = async () => {
  try {
    // Get baseline route (better-sqlite3 is synchronous, so no await needed)
    const baseline = Route.findBaseline();
    
    if (!baseline) {
      throw new Error('No baseline route found');
    }

    // Get all comparison routes
    const comparisonRoutes = Route.findComparisons();

    // Calculate comparison metrics for each route
    const comparisons = comparisonRoutes.map(route => {
      const percentDiff = calculatePercentDiff(route.ghgIntensity, baseline.ghgIntensity);
      const compliant = isCompliant(route.ghgIntensity);

      return {
        routeId: route.routeId,
        baselineIntensity: baseline.ghgIntensity,
        comparisonIntensity: route.ghgIntensity,
        percentDiff: parseFloat(percentDiff.toFixed(2)),
        compliant
      };
    });

    return {
      baseline: baseline, // Route is already a plain object, no need for toJSON()
      comparisons
    };
  } catch (error) {
    throw error;
  }
};

