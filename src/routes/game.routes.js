import { Router } from 'express';
import * as gameController from '../controllers/game.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { idParamSchema } from '../validators/common.schemas.js';
import { createGameSchema, updateGameSchema } from '../validators/game.schemas.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('ADMIN')];

router.get('/', gameController.list);
router.get('/:id', validate({ params: idParamSchema }), gameController.getById);
router.post('/', ...adminOnly, validate({ body: createGameSchema }), gameController.create);
router.patch('/:id', ...adminOnly, validate({ params: idParamSchema, body: updateGameSchema }), gameController.update);
router.delete('/:id', ...adminOnly, validate({ params: idParamSchema }), gameController.remove);

export default router;
