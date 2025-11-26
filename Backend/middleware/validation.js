export const validateRouteId = (req, res, next) => {
  const routeId = req.params.id || req.params.routeId;

  if (!routeId || routeId.trim() === '') {
    return res.status(400).json({
      success: false,
      data: null,
      error: 'Invalid route ID parameter'
    });
  }

  // Set routeId in params for backward compatibility
  req.params.routeId = routeId;
  next();
};

export const validateQueryParams = (req, res, next) => {
  const { vesselType, fuelType, year } = req.query;

  // Validate year if provided
  if (year !== undefined) {
    const yearNum = parseInt(year);
    if (isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Invalid year parameter. Must be a number between 2000 and 2100'
      });
    }
  }

  next();
};

