import { z } from 'zod';
import { paginationSchema } from './common.schemas.js';

export const TOURNAMENT_STATUSES = ['DRAFT', 'REGISTRATION_OPEN', 'ONGOING', 'FINISHED', 'CANCELLED'];

const baseFields = {
  title: z.string().trim().min(3, 'Название должно содержать не менее 3 символов').max(150),
  description: z.string().trim().max(2000).nullable().optional(),
  gameId: z.number().int().positive(),
  startDate: z.coerce.date({ error: 'Некорректная дата начала' }),
  endDate: z.coerce.date({ error: 'Некорректная дата окончания' }).nullable().optional(),
  maxParticipants: z.number().int().min(2, 'Минимум 2 участника').max(1024),
  prizePool: z.number().int().min(0).default(0),
  status: z.enum(TOURNAMENT_STATUSES).default('DRAFT'),
};

const datesAreValid = (data) => !data.endDate || !data.startDate || data.endDate >= data.startDate;
const datesMessage = { message: 'Дата окончания не может быть раньше даты начала', path: ['endDate'] };

export const createTournamentSchema = z.strictObject(baseFields).refine(datesAreValid, datesMessage);

export const updateTournamentSchema = z
  .strictObject({
    ...baseFields,
    prizePool: baseFields.prizePool.removeDefault(),
    status: baseFields.status.removeDefault(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Передайте хотя бы одно поле для изменения')
  .refine(datesAreValid, datesMessage);

export const listTournamentsQuerySchema = z.object({
  ...paginationSchema,
  status: z.enum(TOURNAMENT_STATUSES).optional(),
  gameId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(100).optional(),
});
