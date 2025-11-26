import Route from '../models/Route.js';

class RouteService {
  async getAllRoutes(filters = {}) {
    try {
      const routes = Route.findAll(filters);
      return routes;
    } catch (error) {
      throw new Error(`Failed to fetch routes: ${error.message}`);
    }
  }

  async setBaselineRoute(routeId) {
    try {
      // Validate route exists
      const route = Route.findById(routeId);
      if (!route) {
        throw new Error('Route not found');
      }

      // Set as baseline (this will unset previous baseline)
      const updatedRoute = Route.setAsBaseline(routeId);
      
      if (!updatedRoute) {
        throw new Error('Failed to set baseline route');
      }

      return updatedRoute;
    } catch (error) {
      throw error;
    }
  }
}

export default new RouteService();

