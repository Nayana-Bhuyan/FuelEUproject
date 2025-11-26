import routeService from '../services/routeService.js';

export const getRoutes = async (req, res, next) => {
  try {
    const filters = {
      vesselType: req.query.vesselType,
      fuelType: req.query.fuelType,
      year: req.query.year
    };

    // Remove undefined filters
    Object.keys(filters).forEach(key => {
      if (filters[key] === undefined) {
        delete filters[key];
      }
    });

    console.log('Fetching routes with filters:', filters);
    const routes = await routeService.getAllRoutes(filters);
    console.log(`Successfully retrieved ${routes.length} routes`);

    res.json({
      success: true,
      data: routes,
      error: null
    });
  } catch (error) {
    next(error);
  }
};

export const setBaselineRoute = async (req, res, next) => {
  try {
    const { routeId } = req.params;

    if (!routeId) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Route ID is required'
      });
    }

    console.log(`Setting route ${routeId} as baseline...`);
    const updatedRoute = await routeService.setBaselineRoute(routeId);
    console.log(`Route ${routeId} set as baseline successfully`);

    res.json({
      success: true,
      data: {
        message: 'Baseline route updated successfully',
        route: updatedRoute
      },
      error: null
    });
  } catch (error) {
    if (error.message === 'Route not found') {
      return res.status(404).json({
        success: false,
        data: null,
        error: 'Route not found'
      });
    }
    next(error);
  }
};

