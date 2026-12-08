import { Router } from 'express';
import * as tournamentController from '../controllers/tournament.controller.js';
import * as registrationController from '../controllers/registration.controller.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { idParamSchema } from '../validators/common.schemas.js';
import {
  createTournamentSchema,
  updateTournamentSchema,
  listTournamentsQuerySchema,
} from '../validators/tournament.schemas.js';
import { createRegistrationSchema } from '../validators/registration.schemas.js';

const router = Router();
const adminOnly = [requireAuth, requireRole('ADMIN')];

// Публичные маршруты (guest)
router.get('/', validate({ query: listTournamentsQuerySchema }), tournamentController.list);
router.get('/:id', validate({ params: idParamSchema }), tournamentController.getById);
router.get('/:id/participants', validate({ params: idParamSchema }), tournamentController.participants);
router.get('/:id/results', validate({ params: idParamSchema }), tournamentController.results);

// Регистрация участника (user, admin)
router.post(
  '/:id/registrations',
  requireAuth,
  validate({ params: idParamSchema, body: createRegistrationSchema }),
  registrationController.create,
);

// Управление турнирами (admin)
router.post('/', ...adminOnly, validate({ body: createTournamentSchema }), tournamentController.create);
router.patch(
  '/:id',
  ...adminOnly,
  validate({ params: idParamSchema, body: updateTournamentSchema }),
  tournamentController.update,
);
router.delete('/:id', ...adminOnly, validate({ params: idParamSchema }), tournamentController.remove);

export default router;
