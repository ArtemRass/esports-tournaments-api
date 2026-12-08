import { Router } from 'express';
import * as registrationController from '../controllers/registration.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { idParamSchema } from '../validators/common.schemas.js';
import {
  listRegistrationsQuerySchema,
  updateRegistrationStatusSchema,
  resultSchema,
} from '../validators/registration.schemas.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('ADMIN')];

router.get('/my', requireAuth, registrationController.listMy);
router.delete('/:id', requireAuth, validate({ params: idParamSchema }), registrationController.remove);

router.get('/', ...adminOnly, validate({ query: listRegistrationsQuerySchema }), registrationController.listAll);
router.patch(
  '/:id/status',
  ...adminOnly,
  validate({ params: idParamSchema, body: updateRegistrationStatusSchema }),
  registrationController.updateStatus,
);
router.put(
  '/:id/result',
  ...adminOnly,
  validate({ params: idParamSchema, body: resultSchema }),
  registrationController.setResult,
);
router.delete('/:id/result', ...adminOnly, validate({ params: idParamSchema }), registrationController.removeResult);

export default router;
