import express from 'express';
import { createPool } from '../controllers/poolController.js';

const router = express.Router();

// POST /pools - Create a pool with validation and greedy allocation
router.post('/', createPool);

export default router;

