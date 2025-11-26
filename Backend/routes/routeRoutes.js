import express from 'express';
import { getRoutes, setBaselineRoute } from '../controllers/routeController.js';
import { validateRouteId, validateQueryParams } from '../middleware/validation.js';

const router = express.Router();

// GET /routes - Get all routes with optional filters
router.get('/', (req, res, next) => {
  console.log('GET /routes route matched');
  validateQueryParams(req, res, next);
}, getRoutes);

// POST /routes/:id/baseline - Set a route as baseline
router.post('/:id/baseline', validateRouteId, setBaselineRoute);

export default router;

