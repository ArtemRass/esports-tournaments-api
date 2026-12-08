import { z } from 'zod';

export const REGISTRATION_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];

// userId намеренно отсутствует: владелец заявки определяется по req.user.id
export const createRegistrationSchema = z.strictObject({
  nickname: z
    .string()
    .trim()
    .min(2, 'Никнейм должен содержать не менее 2 символов')
    .max(50)
    .regex(/^[\p{L}\d_.\- ]+$/u, 'Никнейм может содержать буквы, цифры, пробел и символы _ . -'),
});

export const updateRegistrationStatusSchema = z.strictObject({
  status: z.enum(REGISTRATION_STATUSES),
});

export const listRegistrationsQuerySchema = z.object({
  tournamentId: z.coerce.number().int().positive().optional(),
  status: z.enum(REGISTRATION_STATUSES).optional(),
});

export const resultSchema = z.strictObject({
  place: z.number().int().min(1, 'Место должно быть не меньше 1'),
  points: z.number().int().min(0).default(0),
  wins: z.number().int().min(0).default(0),
  losses: z.number().int().min(0).default(0),
});
