import { Router } from 'express';
import authRoutes from './auth.js';
import containerRoutes from './containers.js';

const router: Router = Router();

router.use('/api/auth', authRoutes);
router.use('/api/containers', containerRoutes);

export default router;
