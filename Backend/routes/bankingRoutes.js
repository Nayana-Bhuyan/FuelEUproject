import express from 'express';
import { getBankingRecords, bankPositiveCB, applyBankedSurplus } from '../controllers/bankingController.js';

const router = express.Router();

// GET /banking/records?shipId&year - Get banking records
router.get('/records', getBankingRecords);

// POST /banking/bank - Bank positive CB
router.post('/bank', bankPositiveCB);

// POST /banking/apply - Apply banked surplus
router.post('/apply', applyBankedSurplus);

export default router;

