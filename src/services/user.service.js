import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { publicUserSelect } from '../utils/selects.js';

export function listUsers() {
  return prisma.user.findMany({
    select: { ...publicUserSelect, _count: { select: { registrations: true } } },
    orderBy: { id: 'asc' },
  });
}

/** Назначение роли доступно только администратору; изменить собственную роль нельзя */
export async function updateUserRole(id, role, currentUserId) {
  if (id === currentUserId) {
    throw HttpError.badRequest('Нельзя изменить собственную роль');
  }
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw HttpError.notFound('Пользователь не найден');

  return prisma.user.update({ where: { id }, data: { role }, select: publicUserSelect });
}
