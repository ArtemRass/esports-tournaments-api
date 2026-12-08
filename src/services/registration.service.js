import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { participantUserSelect, publicUserSelect } from '../utils/selects.js';

const registrationInclude = {
  tournament: {
    select: { id: true, title: true, status: true, startDate: true, game: { select: { id: true, title: true } } },
  },
  result: { select: { place: true, points: true, wins: true, losses: true } },
};

async function findRegistrationOrFail(id) {
  const registration = await prisma.registration.findUnique({
    where: { id },
    include: { tournament: true, result: true },
  });
  if (!registration) throw HttpError.notFound('Заявка не найдена');
  return registration;
}

/**
 * Подача заявки на турнир.
 * userId берётся из подтверждённого токена, а не из тела запроса.
 */
export async function createRegistration(tournamentId, userId, { nickname }) {
  const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } });
  if (!tournament) throw HttpError.notFound('Турнир не найден');

  if (tournament.status !== 'REGISTRATION_OPEN') {
    throw HttpError.conflict('Регистрация на этот турнир закрыта');
  }

  const activeCount = await prisma.registration.count({
    where: { tournamentId, status: { in: ['PENDING', 'APPROVED'] } },
  });
  if (activeCount >= tournament.maxParticipants) {
    throw HttpError.conflict('Свободных мест на турнир нет');
  }

  // Повторная заявка того же пользователя или занятый никнейм → P2002 → 409
  return prisma.registration.create({
    data: { tournamentId, userId, nickname },
    include: registrationInclude,
  });
}

/** Заявки текущего пользователя вместе с турниром и результатом */
export function listMyRegistrations(userId) {
  return prisma.registration.findMany({
    where: { userId },
    include: registrationInclude,
    orderBy: { createdAt: 'desc' },
  });
}

/** Все заявки (для администратора) с фильтрами */
export function listRegistrations({ tournamentId, status }) {
  return prisma.registration.findMany({
    where: { ...(tournamentId && { tournamentId }), ...(status && { status }) },
    include: { ...registrationInclude, user: { select: publicUserSelect } },
    orderBy: { createdAt: 'asc' },
  });
}

/** Подтверждение / отклонение заявки администратором */
export async function updateRegistrationStatus(id, status) {
  const registration = await findRegistrationOrFail(id);

  if (status === 'APPROVED' && registration.status !== 'APPROVED') {
    const approved = await prisma.registration.count({
      where: { tournamentId: registration.tournamentId, status: 'APPROVED' },
    });
    if (approved >= registration.tournament.maxParticipants) {
      throw HttpError.conflict('Достигнут лимит подтверждённых участников турнира');
    }
  }

  if (status !== 'APPROVED' && registration.result) {
    throw HttpError.conflict('У заявки уже есть результат: сначала удалите результат');
  }

  return prisma.registration.update({
    where: { id },
    data: { status },
    include: { ...registrationInclude, user: { select: participantUserSelect } },
  });
}

/**
 * Отмена заявки.
 * Пользователь может отменить только свою заявку и только пока открыта регистрация;
 * администратор может удалить любую заявку.
 */
export async function deleteRegistration(id, currentUser) {
  const registration = await findRegistrationOrFail(id);
  const isAdmin = currentUser.role === 'ADMIN';

  if (!isAdmin) {
    if (registration.userId !== currentUser.id) {
      throw HttpError.forbidden('Можно отменить только собственную заявку');
    }
    if (registration.tournament.status !== 'REGISTRATION_OPEN') {
      throw HttpError.conflict('Отменить заявку можно только до закрытия регистрации');
    }
  }

  await prisma.registration.delete({ where: { id } });
}

/** Внесение или изменение результата участника (upsert) */
export async function setResult(registrationId, data) {
  const registration = await findRegistrationOrFail(registrationId);

  if (registration.status !== 'APPROVED') {
    throw HttpError.conflict('Результат можно внести только для подтверждённой заявки');
  }
  if (!['ONGOING', 'FINISHED'].includes(registration.tournament.status)) {
    throw HttpError.conflict('Результаты вносятся только для проводимого или завершённого турнира');
  }
  if (data.place > registration.tournament.maxParticipants) {
    throw HttpError.badRequest('Место не может превышать максимальное число участников турнира');
  }

  const placeTaken = await prisma.result.findFirst({
    where: {
      place: data.place,
      registration: { tournamentId: registration.tournamentId },
      NOT: { registrationId },
    },
  });
  if (placeTaken) {
    throw HttpError.conflict(`Место ${data.place} в этом турнире уже занято другим участником`);
  }

  const result = await prisma.result.upsert({
    where: { registrationId },
    create: { ...data, registrationId },
    update: data,
    include: { registration: { select: { id: true, nickname: true, tournamentId: true } } },
  });

  return { result, created: !registration.result };
}

export async function deleteResult(registrationId) {
  const registration = await findRegistrationOrFail(registrationId);
  if (!registration.result) throw HttpError.notFound('Результат для этой заявки не внесён');
  await prisma.result.delete({ where: { registrationId } });
}
