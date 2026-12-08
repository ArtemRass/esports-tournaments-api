import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { participantUserSelect } from '../utils/selects.js';

/** Связанные данные, возвращаемые вместе с турниром */
const tournamentInclude = {
  game: { select: { id: true, title: true, genre: true } },
  organizer: { select: participantUserSelect },
  _count: { select: { registrations: { where: { status: 'APPROVED' } } } },
};

function withParticipantsCount(tournament) {
  const { _count, ...rest } = tournament;
  return { ...rest, approvedParticipants: _count.registrations };
}

async function ensureGameExists(gameId) {
  const game = await prisma.game.findUnique({ where: { id: gameId } });
  if (!game) throw HttpError.badRequest(`Игра с id=${gameId} не существует`);
}

export async function listTournaments({ page, limit, status, gameId, search }) {
  const where = {
    ...(status && { status }),
    ...(gameId && { gameId }),
    ...(search && { title: { contains: search, mode: 'insensitive' } }),
  };

  const [items, total] = await prisma.$transaction([
    prisma.tournament.findMany({
      where,
      include: tournamentInclude,
      orderBy: { startDate: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.tournament.count({ where }),
  ]);

  return {
    data: items.map(withParticipantsCount),
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getTournamentById(id) {
  const tournament = await prisma.tournament.findUnique({ where: { id }, include: tournamentInclude });
  if (!tournament) throw HttpError.notFound('Турнир не найден');
  return withParticipantsCount(tournament);
}

/** Организатором становится администратор из подтверждённого токена (req.user.id) */
export async function createTournament(data, organizerId) {
  await ensureGameExists(data.gameId);
  const tournament = await prisma.tournament.create({
    data: { ...data, organizerId },
    include: tournamentInclude,
  });
  return withParticipantsCount(tournament);
}

export async function updateTournament(id, data) {
  const current = await getTournamentById(id);

  if (data.gameId) await ensureGameExists(data.gameId);

  const startDate = data.startDate ?? current.startDate;
  const endDate = data.endDate === undefined ? current.endDate : data.endDate;
  if (endDate && endDate < startDate) {
    throw HttpError.badRequest('Дата окончания не может быть раньше даты начала');
  }

  if (data.maxParticipants !== undefined && data.maxParticipants < current.approvedParticipants) {
    throw HttpError.conflict(
      `Нельзя уменьшить лимит участников ниже числа подтверждённых заявок (${current.approvedParticipants})`,
    );
  }

  const tournament = await prisma.tournament.update({ where: { id }, data, include: tournamentInclude });
  return withParticipantsCount(tournament);
}

/** Удаление турнира каскадно удаляет заявки и результаты (onDelete: Cascade) */
export async function deleteTournament(id) {
  await getTournamentById(id);
  await prisma.tournament.delete({ where: { id } });
}

/** Публичный список подтверждённых участников турнира */
export async function getParticipants(tournamentId) {
  await getTournamentById(tournamentId);
  return prisma.registration.findMany({
    where: { tournamentId, status: 'APPROVED' },
    select: {
      id: true,
      nickname: true,
      createdAt: true,
      user: { select: participantUserSelect },
    },
    orderBy: { createdAt: 'asc' },
  });
}

/** Турнирная таблица: результаты, отсортированные по занятому месту */
export async function getResults(tournamentId) {
  const tournament = await getTournamentById(tournamentId);
  const results = await prisma.result.findMany({
    where: { registration: { tournamentId } },
    select: {
      place: true,
      points: true,
      wins: true,
      losses: true,
      registration: { select: { id: true, nickname: true, user: { select: participantUserSelect } } },
    },
    orderBy: [{ place: 'asc' }, { points: 'desc' }],
  });

  return {
    tournament: { id: tournament.id, title: tournament.title, status: tournament.status, game: tournament.game },
    standings: results.map(({ registration, ...r }) => ({
      ...r,
      registrationId: registration.id,
      nickname: registration.nickname,
      player: registration.user,
    })),
  };
}
