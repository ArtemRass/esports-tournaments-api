import { z } from 'zod';

export const createGameSchema = z.strictObject({
  title: z.string().trim().min(1).max(100),
  genre: z.string().trim().min(1).max(50),
});

export const updateGameSchema = createGameSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Передайте хотя бы одно поле для изменения');
