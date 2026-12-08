/**
 * Тестовые данные для демонстрации API.
 * Пароли ниже — учебные, используются только в локальной базе.
 */
import 'dotenv/config';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const hash = (password) => argon2.hash(password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });

async function main() {
  // Очистка таблиц и сброс счётчиков id, чтобы идентификаторы тестовых данных были предсказуемыми
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "results", "registrations", "tournaments", "games", "users" RESTART IDENTITY CASCADE',
  );

  const admin = await prisma.user.create({
    data: { email: 'admin@esports.local', name: 'Главный администратор', role: 'ADMIN', passwordHash: await hash('Admin12345') },
  });

  const playersData = [
    { email: 'player1@esports.local', name: 'Алихан Серикович' },
    { email: 'player2@esports.local', name: 'Дмитрий Ким' },
    { email: 'player3@esports.local', name: 'Айгерим Нурланова' },
    { email: 'player4@esports.local', name: 'Тимур Ахметов' },
  ];
  const userHash = await hash('User12345');
  const players = [];
  for (const p of playersData) {
    players.push(await prisma.user.create({ data: { ...p, passwordHash: userHash } }));
  }

  const cs2 = await prisma.game.create({ data: { title: 'Counter-Strike 2', genre: 'Тактический шутер' } });
  const dota2 = await prisma.game.create({ data: { title: 'Dota 2', genre: 'MOBA' } });
  const valorant = await prisma.game.create({ data: { title: 'Valorant', genre: 'Тактический шутер' } });
  await prisma.game.create({ data: { title: 'EA Sports FC 25', genre: 'Спортивный симулятор' } });

  const cup = await prisma.tournament.create({
    data: {
      title: 'Almaty Winter Cup 2026',
      description: 'Открытый турнир 1v1 по Counter-Strike 2 (aim-карты)',
      gameId: cs2.id,
      organizerId: admin.id,
      startDate: new Date('2026-12-20T10:00:00Z'),
      endDate: new Date('2026-12-21T18:00:00Z'),
      maxParticipants: 16,
      prizePool: 300000,
      status: 'REGISTRATION_OPEN',
    },
  });

  const league = await prisma.tournament.create({
    data: {
      title: 'Hexlet College Dota 2 League',
      description: 'Студенческая лига по Dota 2 (формат 1v1, mid only)',
      gameId: dota2.id,
      organizerId: admin.id,
      startDate: new Date('2026-11-10T09:00:00Z'),
      endDate: new Date('2026-11-12T17:00:00Z'),
      maxParticipants: 8,
      prizePool: 150000,
      status: 'FINISHED',
    },
  });

  await prisma.tournament.create({
    data: {
      title: 'Valorant Spring Clash',
      description: 'Весенний турнир, регистрация откроется в феврале',
      gameId: valorant.id,
      organizerId: admin.id,
      startDate: new Date('2027-03-15T10:00:00Z'),
      maxParticipants: 32,
      prizePool: 500000,
      status: 'DRAFT',
    },
  });

  // Заявки на открытый турнир
  await prisma.registration.create({ data: { tournamentId: cup.id, userId: players[0].id, nickname: 'AliKhan', status: 'APPROVED' } });
  await prisma.registration.create({ data: { tournamentId: cup.id, userId: players[1].id, nickname: 'D1ma_Kim' } });

  // Завершённый турнир с результатами
  const nicks = ['AliKhan', 'D1ma_Kim', 'Aigerim', 'TimurA'];
  const stats = [
    { place: 1, points: 12, wins: 4, losses: 0 },
    { place: 2, points: 9, wins: 3, losses: 1 },
    { place: 3, points: 6, wins: 2, losses: 2 },
    { place: 4, points: 3, wins: 1, losses: 3 },
  ];
  for (let i = 0; i < players.length; i += 1) {
    await prisma.registration.create({
      data: {
        tournamentId: league.id,
        userId: players[i].id,
        nickname: nicks[i],
        status: 'APPROVED',
        result: { create: stats[i] },
      },
    });
  }

  // Дополнительные игроки и турниры, чтобы на сайте было что показать.
  // Добавляются после основных данных, поэтому id из примеров выше не меняются.
  const morePlayers = [
    { email: 'player5@esports.local', name: 'Арман Жумабаев' },
    { email: 'player6@esports.local', name: 'Екатерина Лим' },
    { email: 'player7@esports.local', name: 'Нурсултан Абенов' },
    { email: 'player8@esports.local', name: 'Мадина Сейткали' },
  ];
  for (const p of morePlayers) {
    players.push(await prisma.user.create({ data: { ...p, passwordHash: userHash } }));
  }
  const fc = await prisma.game.findFirst({ where: { title: 'EA Sports FC 25' } });

  const tournament = (data) => prisma.tournament.create({ data: { organizerId: admin.id, ...data } });
  const astana = await tournament({
    title: 'Astana CS2 Night Series',
    description: 'Вечерняя серия матчей 1v1 по Counter-Strike 2. Игры по средам, лучший из трёх раундов.',
    gameId: cs2.id,
    startDate: new Date('2026-12-02T14:00:00Z'),
    endDate: new Date('2026-12-16T18:00:00Z'),
    maxParticipants: 8,
    prizePool: 120000,
    status: 'ONGOING',
  });
  await tournament({
    title: 'Valorant Student Cup',
    description: 'Турнир для студентов колледжей. Формат 1v1 на карте Ascent, нужна подтверждённая учётная запись.',
    gameId: valorant.id,
    startDate: new Date('2027-01-17T09:00:00Z'),
    endDate: new Date('2027-01-18T17:00:00Z'),
    maxParticipants: 24,
    prizePool: 250000,
    status: 'REGISTRATION_OPEN',
  });
  const fcCup = await tournament({
    title: 'FC 25 Weekend Cup',
    description: 'Турнир выходного дня по EA Sports FC 25: олимпийская система, матчи по 6 минут.',
    gameId: fc.id,
    startDate: new Date('2026-12-27T08:00:00Z'),
    endDate: new Date('2026-12-27T16:00:00Z'),
    maxParticipants: 16,
    prizePool: 80000,
    status: 'REGISTRATION_OPEN',
  });
  const autumn = await tournament({
    title: 'Dota 2 Autumn Mid Cup',
    description: 'Осенний турнир 1v1 по Dota 2 на центральной линии: до двух убийств или первой башни.',
    gameId: dota2.id,
    startDate: new Date('2026-10-04T09:00:00Z'),
    endDate: new Date('2026-10-05T17:00:00Z'),
    maxParticipants: 8,
    prizePool: 100000,
    status: 'FINISHED',
  });
  await tournament({
    title: 'CS2 Retake Showmatch',
    description: 'Показательный турнир отменён из-за переноса площадки.',
    gameId: cs2.id,
    startDate: new Date('2026-11-22T12:00:00Z'),
    maxParticipants: 8,
    prizePool: 50000,
    status: 'CANCELLED',
  });

  const register = (tournamentId, i, nickname, status = 'APPROVED', result) =>
    prisma.registration.create({
      data: { tournamentId, userId: players[i].id, nickname, status, ...(result && { result: { create: result } }) },
    });

  await register(cup.id, 4, 'ArmanZ');
  await register(cup.id, 5, 'KateLim', 'PENDING');

  const astanaRoster = [[0, 'AliKhan', 3, 2, 1, 6], [4, 'ArmanZ', 1, 3, 0, 9], [6, 'Nurik', 2, 2, 1, 6], [3, 'TimurA', 4, 0, 3, 0]];
  for (const [i, nick, place, wins, losses, points] of astanaRoster) {
    await register(astana.id, i, nick, 'APPROVED', { place, wins, losses, points });
  }
  await register(fcCup.id, 5, 'KateLim');
  await register(fcCup.id, 7, 'MadiSe');
  await register(fcCup.id, 2, 'Aigerim', 'PENDING');

  const autumnRoster = [[2, 'Aigerim', 1, 3, 0, 9], [6, 'Nurik', 2, 2, 1, 6], [1, 'D1ma_Kim', 3, 1, 2, 3], [7, 'MadiSe', 4, 0, 3, 0]];
  for (const [i, nick, place, wins, losses, points] of autumnRoster) {
    await register(autumn.id, i, nick, 'APPROVED', { place, wins, losses, points });
  }

  const counts = await Promise.all([
    prisma.user.count(), prisma.game.count(), prisma.tournament.count(), prisma.registration.count(), prisma.result.count(),
  ]);
  console.log(`Тестовые данные загружены: пользователей ${counts[0]}, игр ${counts[1]}, турниров ${counts[2]}, заявок ${counts[3]}, результатов ${counts[4]}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
