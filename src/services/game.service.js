import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/HttpError.js';

export function listGames() {
  return prisma.game.findMany({
    orderBy: { title: 'asc' },
    include: { _count: { select: { tournaments: true } } },
  });
}

/** Получение игры вместе со связанными турнирами (Prisma include + select) */
export async function getGameById(id) {
  const game = await prisma.game.findUnique({
    where: { id },
    include: {
      tournaments: {
        select: { id: true, title: true, status: true, startDate: true, maxParticipants: true },
        orderBy: { startDate: 'asc' },
      },
    },
  });
  if (!game) throw HttpError.notFound('Игра не найдена');
  return game;
}

export function createGame(data) {
  return prisma.game.create({ data });
}

export async function updateGame(id, data) {
  await getGameById(id);
  return prisma.game.update({ where: { id }, data });
}

export async function deleteGame(id) {
  const game = await prisma.game.findUnique({
    where: { id },
    include: { _count: { select: { tournaments: true } } },
  });
  if (!game) throw HttpError.notFound('Игра не найдена');
  if (game._count.tournaments > 0) {
    throw HttpError.conflict('Нельзя удалить игру, по которой существуют турниры');
  }
  await prisma.game.delete({ where: { id } });
}
