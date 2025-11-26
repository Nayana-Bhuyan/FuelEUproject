import { Router } from 'express';
import { BankingController } from '../controllers/BankingController';

const router = Router();

router.post('/bank', BankingController.bank);
router.post('/apply', BankingController.apply);

export default router;

