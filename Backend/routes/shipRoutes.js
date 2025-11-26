import express from 'express';
import { getShips } from '../controllers/shipController.js';

const router = express.Router();

// GET /ships?year - Get all ships for a specific year
router.get('/', getShips);

export default router;

