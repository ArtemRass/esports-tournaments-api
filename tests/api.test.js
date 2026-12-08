/**
 * Интеграционные тесты REST API (node:test + Supertest).
 * Перед запуском: база подготовлена (npx prisma migrate deploy) и заполнена (npm run seed).
 * Тесты создают собственные данные и удаляют их после выполнения.
 */
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

const app = createApp();
const api = request(app);
const uid = Date.now();
const auth = (token) => ({ Authorization: `Bearer ${token}` });

let adminToken;
let userToken;
let user2Token;
let userId;
let gameId;
let tournamentId;
let registrationId;
let registration2Id;

before(async () => {
  const res = await api.post('/api/auth/login').send({ email: 'admin@esports.local', password: 'Admin12345' });
  assert.equal(res.status, 200, 'Запустите npm run seed перед тестами');
  adminToken = res.body.accessToken;
});

after(async () => {
  await prisma.tournament.deleteMany({ where: { title: { startsWith: `Test Cup ${uid}` } } });
  await prisma.game.deleteMany({ where: { title: `Test Game ${uid}` } });
  await prisma.user.deleteMany({ where: { email: { endsWith: `.${uid}@test.local` } } });
  await prisma.$disconnect();
});

describe('Аутентификация', () => {
  test('POST /api/auth/register — успешная регистрация (201), роль USER, нет passwordHash', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ email: `player.${uid}@test.local`, name: 'Тестовый игрок', password: 'Secret123' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'USER');
    assert.equal(res.body.user.passwordHash, undefined);
    assert.ok(res.body.accessToken);
    userToken = res.body.accessToken;
    userId = res.body.user.id;
  });

  test('POST /api/auth/register — попытка назначить себе роль admin отклоняется (400)', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ email: `hacker.${uid}@test.local`, name: 'Хакер', password: 'Secret123', role: 'ADMIN' });
    assert.equal(res.status, 400);
  });

  test('POST /api/auth/register — повторный email (409)', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ email: `player.${uid}@test.local`, name: 'Дубликат', password: 'Secret123' });
    assert.equal(res.status, 409);
  });

  test('POST /api/auth/register — невалидные данные (400) с описанием полей', async () => {
    const res = await api.post('/api/auth/register').send({ email: 'not-email', name: 'A', password: '123' });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.length >= 3);
  });

  test('POST /api/auth/login — неверный пароль (401)', async () => {
    const res = await api.post('/api/auth/login').send({ email: `player.${uid}@test.local`, password: 'Wrong1234' });
    assert.equal(res.status, 401);
  });

  test('POST /api/auth/login — второй пользователь получает JWT (200)', async () => {
    await api
      .post('/api/auth/register')
      .send({ email: `second.${uid}@test.local`, name: 'Второй игрок', password: 'Secret123' });
    const res = await api.post('/api/auth/login').send({ email: `second.${uid}@test.local`, password: 'Secret123' });
    assert.equal(res.status, 200);
    assert.equal(res.body.tokenType, 'Bearer');
    user2Token = res.body.accessToken;
  });

  test('GET /api/auth/me — без токена (401), с токеном (200)', async () => {
    assert.equal((await api.get('/api/auth/me')).status, 401);
    assert.equal((await api.get('/api/auth/me').set(auth('broken.token.value'))).status, 401);
    const res = await api.get('/api/auth/me').set(auth(userToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.id, userId);
  });
});

describe('Игры', () => {
  test('POST /api/games — user получает 403, admin создаёт игру (201)', async () => {
    const body = { title: `Test Game ${uid}`, genre: 'Файтинг' };
    assert.equal((await api.post('/api/games').set(auth(userToken)).send(body)).status, 403);
    const res = await api.post('/api/games').set(auth(adminToken)).send(body);
    assert.equal(res.status, 201);
    gameId = res.body.data.id;
  });

  test('GET /api/games — публичный список (200)', async () => {
    const res = await api.get('/api/games');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.data));
  });
});

describe('Турниры: полный CRUD', () => {
  test('POST /api/tournaments — без JWT (401)', async () => {
    const res = await api.post('/api/tournaments').send({});
    assert.equal(res.status, 401);
  });

  test('POST /api/tournaments — user (403)', async () => {
    const res = await api.post('/api/tournaments').set(auth(userToken)).send({});
    assert.equal(res.status, 403);
  });

  test('POST /api/tournaments — невалидные данные (400)', async () => {
    const res = await api
      .post('/api/tournaments')
      .set(auth(adminToken))
      .send({ title: 'X', gameId: 'abc', startDate: 'вчера', maxParticipants: 1 });
    assert.equal(res.status, 400);
  });

  test('POST /api/tournaments — несуществующая игра (400)', async () => {
    const res = await api
      .post('/api/tournaments')
      .set(auth(adminToken))
      .send({ title: `Test Cup ${uid} bad`, gameId: 999999, startDate: '2027-01-10T10:00:00Z', maxParticipants: 8 });
    assert.equal(res.status, 400);
  });

  test('POST /api/tournaments — admin создаёт турнир (201), организатор из JWT', async () => {
    const res = await api.post('/api/tournaments').set(auth(adminToken)).send({
      title: `Test Cup ${uid}`,
      description: 'Турнир для автотестов',
      gameId,
      startDate: '2027-01-10T10:00:00Z',
      endDate: '2027-01-11T18:00:00Z',
      maxParticipants: 2,
      prizePool: 10000,
      status: 'REGISTRATION_OPEN',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.game.id, gameId);
    assert.equal(res.body.data.organizer.name, 'Главный администратор');
    tournamentId = res.body.data.id;
  });

  test('GET /api/tournaments — список с фильтром и пагинацией (200)', async () => {
    const res = await api.get(`/api/tournaments?gameId=${gameId}&page=1&limit=5`);
    assert.equal(res.status, 200);
    assert.equal(res.body.meta.total, 1);
    assert.equal(res.body.data[0].id, tournamentId);
  });

  test('GET /api/tournaments/:id — по ID (200), несуществующий (404), некорректный id (400)', async () => {
    assert.equal((await api.get(`/api/tournaments/${tournamentId}`)).status, 200);
    assert.equal((await api.get('/api/tournaments/999999')).status, 404);
    assert.equal((await api.get('/api/tournaments/abc')).status, 400);
  });

  test('PATCH /api/tournaments/:id — частичное изменение (200)', async () => {
    const res = await api.patch(`/api/tournaments/${tournamentId}`).set(auth(adminToken)).send({ prizePool: 25000 });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.prizePool, 25000);
  });

  test('PATCH /api/tournaments/:id — дата окончания раньше начала (400)', async () => {
    const res = await api
      .patch(`/api/tournaments/${tournamentId}`)
      .set(auth(adminToken))
      .send({ endDate: '2026-01-01T00:00:00Z' });
    assert.equal(res.status, 400);
  });
});

describe('Регистрация участников', () => {
  test('POST /api/tournaments/:id/registrations — userId из тела запрещён (400)', async () => {
    const res = await api
      .post(`/api/tournaments/${tournamentId}/registrations`)
      .set(auth(userToken))
      .send({ nickname: 'Hacker', userId: 1 });
    assert.equal(res.status, 400);
  });

  test('POST /api/tournaments/:id/registrations — заявка подана (201)', async () => {
    const res = await api
      .post(`/api/tournaments/${tournamentId}/registrations`)
      .set(auth(userToken))
      .send({ nickname: 'TestPlayer' });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, 'PENDING');
    assert.equal(res.body.data.userId, userId);
    registrationId = res.body.data.id;
  });

  test('POST /api/tournaments/:id/registrations — повторная заявка (409)', async () => {
    const res = await api
      .post(`/api/tournaments/${tournamentId}/registrations`)
      .set(auth(userToken))
      .send({ nickname: 'TestPlayer2' });
    assert.equal(res.status, 409);
  });

  test('GET /api/registrations/my — свои заявки со связанным турниром (200)', async () => {
    const res = await api.get('/api/registrations/my').set(auth(userToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.data[0].tournament.id, tournamentId);
  });

  test('DELETE /api/registrations/:id — чужую заявку отменить нельзя (403)', async () => {
    const res = await api.delete(`/api/registrations/${registrationId}`).set(auth(user2Token));
    assert.equal(res.status, 403);
  });

  test('GET /api/registrations — только admin (403 / 200)', async () => {
    assert.equal((await api.get('/api/registrations').set(auth(userToken))).status, 403);
    const res = await api.get(`/api/registrations?tournamentId=${tournamentId}`).set(auth(adminToken));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
  });

  test('PATCH /api/registrations/:id/status — admin подтверждает заявку (200)', async () => {
    const res = await api
      .patch(`/api/registrations/${registrationId}/status`)
      .set(auth(adminToken))
      .send({ status: 'APPROVED' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'APPROVED');
  });

  test('Лимит участников: третий участник получает 409', async () => {
    const res2 = await api
      .post(`/api/tournaments/${tournamentId}/registrations`)
      .set(auth(user2Token))
      .send({ nickname: 'SecondPlayer' });
    assert.equal(res2.status, 201);
    registration2Id = res2.body.data.id;
    await api.patch(`/api/registrations/${registration2Id}/status`).set(auth(adminToken)).send({ status: 'APPROVED' });

    const reg = await api
      .post('/api/auth/register')
      .send({ email: `third.${uid}@test.local`, name: 'Третий игрок', password: 'Secret123' });
    const res3 = await api
      .post(`/api/tournaments/${tournamentId}/registrations`)
      .set(auth(reg.body.accessToken))
      .send({ nickname: 'ThirdPlayer' });
    assert.equal(res3.status, 409);
  });

  test('GET /api/tournaments/:id/participants — публичный список без email (200)', async () => {
    const res = await api.get(`/api/tournaments/${tournamentId}/participants`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 2);
    assert.equal(res.body.data[0].user.email, undefined);
  });
});

describe('Учёт результатов', () => {
  test('PUT /api/registrations/:id/result — пока турнир не начат (409)', async () => {
    const res = await api.put(`/api/registrations/${registrationId}/result`).set(auth(adminToken)).send({ place: 1 });
    assert.equal(res.status, 409);
  });

  test('PUT /api/registrations/:id/result — user (403)', async () => {
    const res = await api.put(`/api/registrations/${registrationId}/result`).set(auth(userToken)).send({ place: 1 });
    assert.equal(res.status, 403);
  });

  test('PUT /api/registrations/:id/result — admin вносит результаты (201) и изменяет (200)', async () => {
    await api.patch(`/api/tournaments/${tournamentId}`).set(auth(adminToken)).send({ status: 'ONGOING' });
    const created = await api
      .put(`/api/registrations/${registrationId}/result`)
      .set(auth(adminToken))
      .send({ place: 2, points: 3, wins: 1, losses: 1 });
    assert.equal(created.status, 201);
    const updated = await api
      .put(`/api/registrations/${registrationId}/result`)
      .set(auth(adminToken))
      .send({ place: 1, points: 6, wins: 2, losses: 0 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.place, 1);
  });

  test('PUT /api/registrations/:id/result — занятое место (409)', async () => {
    const res = await api.put(`/api/registrations/${registration2Id}/result`).set(auth(adminToken)).send({ place: 1 });
    assert.equal(res.status, 409);
  });

  test('GET /api/tournaments/:id/results — турнирная таблица (200)', async () => {
    await api
      .put(`/api/registrations/${registration2Id}/result`)
      .set(auth(adminToken))
      .send({ place: 2, points: 0, wins: 0, losses: 2 });
    const res = await api.get(`/api/tournaments/${tournamentId}/results`);
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.data.standings.map((s) => s.nickname),
      ['TestPlayer', 'SecondPlayer'],
    );
  });

  test('DELETE /api/registrations/:id — после закрытия регистрации user отменить не может (409)', async () => {
    const res = await api.delete(`/api/registrations/${registration2Id}`).set(auth(user2Token));
    assert.equal(res.status, 409);
  });
});

describe('Администрирование и удаление', () => {
  test('GET /api/users — user (403), admin (200) без passwordHash', async () => {
    assert.equal((await api.get('/api/users').set(auth(userToken))).status, 403);
    const res = await api.get('/api/users').set(auth(adminToken));
    assert.equal(res.status, 200);
    assert.ok(res.body.data.every((u) => u.passwordHash === undefined));
  });

  test('DELETE /api/games/:id — игра с турнирами не удаляется (409)', async () => {
    const res = await api.delete(`/api/games/${gameId}`).set(auth(adminToken));
    assert.equal(res.status, 409);
  });

  test('DELETE /api/tournaments/:id — user (403), admin (204), повторно (404)', async () => {
    assert.equal((await api.delete(`/api/tournaments/${tournamentId}`).set(auth(userToken))).status, 403);
    assert.equal((await api.delete(`/api/tournaments/${tournamentId}`).set(auth(adminToken))).status, 204);
    assert.equal((await api.delete(`/api/tournaments/${tournamentId}`).set(auth(adminToken))).status, 404);
    const count = await prisma.registration.count({ where: { tournamentId } });
    assert.equal(count, 0, 'Заявки удалены каскадно');
  });

  test('Неизвестный маршрут (404) и некорректный JSON (400)', async () => {
    assert.equal((await api.get('/api/unknown')).status, 404);
    const res = await api
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": broken');
    assert.equal(res.status, 400);
  });
});
