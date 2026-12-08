import { Router } from 'express';
import authRoutes from './auth.routes.js';
import gameRoutes from './game.routes.js';
import tournamentRoutes from './tournament.routes.js';
import registrationRoutes from './registration.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

router.use('/auth', authRoutes);
router.use('/games', gameRoutes);
router.use('/tournaments', tournamentRoutes);
router.use('/registrations', registrationRoutes);
router.use('/users', userRoutes);

export default router;
