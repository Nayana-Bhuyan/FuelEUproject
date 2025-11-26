import { Router } from 'express';
import { ComplianceController } from '../controllers/ComplianceController';

const router = Router();

router.get('/cb', ComplianceController.getCompliance);

export default router;

