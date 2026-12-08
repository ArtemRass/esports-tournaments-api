import { z } from 'zod';

// Сообщения встроенных проверок Zod на русском языке
z.config(z.locales.ru());

/** Параметр :id в URL — положительное целое число */
export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('id должен быть положительным целым числом'),
});

/** Параметры постраничного вывода */
export const paginationSchema = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};
