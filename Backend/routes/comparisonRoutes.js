import express from 'express';
import { getRoutesComparison } from '../controllers/comparisonController.js';

const router = express.Router();

// GET /routes/comparison
router.get('/comparison', getRoutesComparison);

export default router;

