import express from 'express';
import { computeCB, getAdjustedCB } from '../controllers/complianceController.js';

const router = express.Router();

// GET /compliance/cb?shipId&year - Compute and store CB snapshot
router.get('/cb', computeCB);

// GET /compliance/adjusted-cb?shipId&year - Return CB after bank applications
router.get('/adjusted-cb', getAdjustedCB);

export default router;

