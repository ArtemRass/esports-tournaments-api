import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { idParamSchema } from '../validators/common.schemas.js';
import { updateRoleSchema } from '../validators/user.schemas.js';

const router = Router();

// Все маршруты раздела доступны только администратору
router.use(requireAuth, requireRole('ADMIN'));

router.get('/', userController.list);
router.patch('/:id/role', validate({ params: idParamSchema, body: updateRoleSchema }), userController.updateRole);

export default router;
