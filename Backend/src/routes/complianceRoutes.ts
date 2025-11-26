import { Router } from 'express';
import { ComplianceController } from '../controllers/complianceController';

const router = Router();

router.get('/adjusted-cb', ComplianceController.getAdjustedCB);

export default router;

