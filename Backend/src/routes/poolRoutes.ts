import { Router } from 'express';
import { PoolController } from '../controllers/poolController';

const router = Router();

router.post('/', PoolController.createPool);

export default router;

