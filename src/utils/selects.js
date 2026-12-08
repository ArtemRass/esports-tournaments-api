/**
 * Общие наборы полей для Prisma select.
 * Гарантируют, что passwordHash никогда не попадёт в ответ API.
 */
export const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
};

/** Минимальные публичные сведения об участнике (без email) */
export const participantUserSelect = {
  id: true,
  name: true,
};
