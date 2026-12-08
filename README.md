# REST API для регистрации участников и учёта результатов киберспортивных турниров

Курсовая работа по ПМ4 «Разработка браузерных приложений».
Автор: **Рассказов Артём Витальевич**.

Серверное приложение позволяет вести каталог киберспортивных дисциплин и турниров, принимать заявки игроков на участие, подтверждать их и фиксировать итоговые результаты (место, очки, победы, поражения) с формированием публичной турнирной таблицы.

**Технологии:** Node.js 20+ (JavaScript, ES Modules), Express.js 5, Prisma ORM 6, PostgreSQL 14+, Argon2id, JSON Web Token, Zod, Helmet, node:test + Supertest. Веб-интерфейс «Лобби»: HTML, CSS и JavaScript (ES Modules) без сборки, раздаётся тем же сервером Express.

![Главная страница сайта](docs/screenshots/home.png)

---

## Содержание

1. [Возможности](#возможности)
1. [Сайт (веб-интерфейс)](#сайт-веб-интерфейс)
2. [Структура проекта](#структура-проекта)
3. [ER-диаграмма](#er-диаграмма)
4. [Установка и запуск](#установка-и-запуск)
5. [Тестовые учётные записи](#тестовые-учётные-записи)
6. [Роли и матрица доступа](#роли-и-матрица-доступа)
7. [Формат ответов и ошибок](#формат-ответов-и-ошибок)
8. [Документация endpoint-ов](#документация-endpoint-ов)
9. [Тестирование](#тестирование)
10. [Безопасность](#безопасность)

---

## Возможности

- регистрация и вход пользователей, выдача JWT (access-токен, алгоритм HS256);
- хранение паролей только в виде хеша Argon2id;
- роли `USER` и `ADMIN`, серверная проверка прав (`requireAuth`, `requireRole`);
- полный CRUD турниров (основная сущность) с фильтрацией, поиском и пагинацией;
- CRUD игровых дисциплин;
- подача и отмена заявок на участие, модерация заявок администратором, контроль лимита мест;
- внесение результатов и публичная турнирная таблица;
- связанные выборки Prisma `include` / `select` (турнир + игра + организатор, заявка + турнир + результат);
- валидация входных данных (Zod) и централизованная обработка ошибок 400/401/403/404/409/500;
- 37 автоматических интеграционных тестов;
- сайт «Лобби» для игроков и организаторов поверх этого API.

## Сайт (веб-интерфейс)

Сайт открывается по адресу **http://localhost:3000** сразу после `npm run dev` — отдельно запускать ничего не нужно: Express раздаёт файлы из каталога `public/`, а сайт обращается к API по адресу `/api`.

Сайт оформлен как тёмная панель управления: слева боковое меню с разделами (рядом с «Турниры» показано число турниров с открытым набором), сверху «хлебные крошки» и одна кнопка **«Войти»**. Она открывает окно с двумя вкладками, «Вход» и «Регистрация». После входа на её месте появляется кнопка **«Аккаунт»** с меню: имя, роль, «Мои заявки», для администратора «Управление» и «Создать турнир», «Выйти». Обложки игр и иллюстрации нарисованы кодом в SVG (`public/js/ui/art.js`), внешние картинки не нужны.

| Страница | Адрес | Кто видит | Что можно сделать |
|---|---|---|---|
| Обзор | `#/` | все | цифры по турнирам, карточки турниров с открытым набором, ближайшие турниры, лучшие игроки, игры, мировая сцена, шаги участия |
| Расписание турниров | `#/tournaments` | все | список или карточки, фильтры по статусу и игре, поиск; фильтры сохраняются в адресе (`#/tournaments?game=2&status=FINISHED`) |
| Турнир | `#/tournaments/:id` | все | обложка, сведения, заполненность мест, турнирная таблица, участники; игрок подаёт заявку; администратор меняет статус, подтверждает и отклоняет заявки, вносит результаты, удаляет турнир |
| Игры | `#/games` | все | плитки и список дисциплин; администратор добавляет игры, меняет жанр прямо в таблице, удаляет игры |
| Мировая сцена | `#/world` | все | крупные международные турниры 2026 года (PGL Major Singapore, Worlds, VALORANT Champions, The International, Esports World Cup) со ссылками на источники; данные заданы вручную в `public/js/data/world.js` |
| Вход, регистрация | кнопка «Войти» (или `#/login`, `#/register`) | гость | окно с вкладками; JWT хранится в localStorage |
| Мои заявки | `#/my` | игрок | статусы своих заявок, результаты, отмена заявки |
| Управление | `#/admin` | администратор | цифры, очередь заявок на рассмотрении, роли пользователей |
| Создание и изменение турнира | `#/admin/tournaments/new`, `#/admin/tournaments/:id/edit` | администратор | форма турнира |

Удаление и отмена подтверждаются в собственном окне сайта, а не в системном `confirm()`.

Структура `public/js`: `api.js` — клиент API (добавляет заголовок `Authorization: Bearer`, обрабатывает ошибки), `app.js` — боковое меню и маршрутизация по hash, `dom.js` и `actions.js` — общие помощники, `ui/` — окна, иконки, карточки и SVG-иллюстрации, `data/world.js` — данные раздела «Мировая сцена», `views/` — страницы. Ограничения прав на сайте только скрывают лишние кнопки; настоящая проверка выполняется сервером (401/403).

| Расписание | Мировая сцена |
|---|---|
| ![Расписание](docs/screenshots/schedule.png) | ![Мировая сцена](docs/screenshots/world.png) |

| Турнирная таблица | Управление турниром |
|---|---|
| ![Таблица](docs/screenshots/results.png) | ![Управление](docs/screenshots/admin-tournament.png) |

| Окно входа и регистрации | Телефон |
|---|---|
| ![Вход](docs/screenshots/auth.png) | ![Телефон](docs/screenshots/mobile.png) |

## Структура проекта

```
esports-tournaments-api/
├── prisma/
│   ├── migrations/            # SQL-миграции, созданные Prisma Migrate
│   ├── schema.prisma          # модель данных
│   └── seed.js                # тестовые данные
├── src/
│   ├── config/                # env.js (переменные окружения), prisma.js (Prisma Client)
│   ├── routes/                # маршруты: URL + цепочка middleware
│   ├── controllers/           # обработчики HTTP: читают req, формируют res
│   ├── services/              # бизнес-логика и запросы к БД через Prisma
│   ├── middleware/            # requireAuth, requireRole, validate, errorHandler, notFound
│   ├── validators/            # схемы Zod для тела, параметров и query
│   ├── utils/                 # HttpError, общие наборы полей select
│   ├── app.js                 # сборка Express-приложения
│   └── server.js              # запуск HTTP-сервера
├── public/                    # сайт: index.html, css/, js/ (api-клиент, маршрутизатор, страницы)
├── tests/api.test.js          # интеграционные тесты (node:test + Supertest)
├── docs/                      # ER-диаграмма и схемы
├── requests.http              # готовые запросы для VS Code REST Client
├── .env.example               # шаблон переменных окружения
└── package.json
```

Поток обработки запроса: **Route → Middleware → Controller → Service → Prisma Client → PostgreSQL**.

![Архитектура](docs/architecture.png)

## ER-диаграмма

![ER-диаграмма](docs/er-diagram.png)

```mermaid
erDiagram
    users ||--o{ tournaments : "организует (organizer_id)"
    games ||--o{ tournaments : "дисциплина (game_id)"
    users ||--o{ registrations : "подаёт заявки (user_id)"
    tournaments ||--o{ registrations : "заявки (tournament_id)"
    registrations ||--o| results : "результат (registration_id)"

    users {
        int id PK
        varchar email UK
        varchar name
        text password_hash
        enum role "USER | ADMIN"
        timestamp created_at
        timestamp updated_at
    }
    games {
        int id PK
        varchar title UK
        varchar genre
        timestamp created_at
    }
    tournaments {
        int id PK
        varchar title
        text description
        int game_id FK
        int organizer_id FK
        timestamp start_date
        timestamp end_date
        int max_participants
        int prize_pool
        enum status "DRAFT | REGISTRATION_OPEN | ONGOING | FINISHED | CANCELLED"
        timestamp created_at
        timestamp updated_at
    }
    registrations {
        int id PK
        int user_id FK
        int tournament_id FK
        varchar nickname
        enum status "PENDING | APPROVED | REJECTED"
        timestamp created_at
        timestamp updated_at
    }
    results {
        int id PK
        int registration_id FK,UK
        int place
        int points
        int wins
        int losses
        timestamp created_at
        timestamp updated_at
    }
```

Ограничения целостности:

| Связь | Внешний ключ | Кратность | При удалении |
|---|---|---|---|
| games → tournaments | `tournaments.game_id` | 1 : 0..* | RESTRICT (игру с турнирами удалить нельзя, 409) |
| users → tournaments | `tournaments.organizer_id` | 1 : 0..* | RESTRICT |
| tournaments → registrations | `registrations.tournament_id` | 1 : 0..* | CASCADE |
| users → registrations | `registrations.user_id` | 1 : 0..* | CASCADE |
| registrations → results | `results.registration_id` (UNIQUE) | 1 : 0..1 | CASCADE |

Уникальные ограничения: `users.email`, `games.title`, `registrations(tournament_id, user_id)` — один игрок подаёт одну заявку на турнир, `registrations(tournament_id, nickname)` — никнейм уникален в пределах турнира.

## Установка и запуск

### 1. Требования

- [Node.js](https://nodejs.org/) версии 20 или новее (проверка: `node -v`);
- [PostgreSQL](https://www.postgresql.org/download/) 14 или новее (на Windows — установщик EDB, при установке задайте пароль пользователя `postgres`);
- Git.

### 2. Получение кода и зависимостей

```bash
git clone https://github.com/<ваш-логин>/esports-tournaments-api.git
cd esports-tournaments-api
npm install
```

### 3. Создание базы данных

В psql или pgAdmin:

```sql
CREATE DATABASE esports_tournaments;
```

### 4. Настройка переменных окружения

```bash
cp .env.example .env        # Windows (PowerShell): Copy-Item .env.example .env
```

Откройте `.env` и укажите свой пароль PostgreSQL в `DATABASE_URL` и длинную случайную строку в `JWT_SECRET`. Сгенерировать секрет можно командой:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

| Переменная | Назначение | Пример |
|---|---|---|
| `DATABASE_URL` | строка подключения к PostgreSQL | `postgresql://postgres:пароль@localhost:5432/esports_tournaments?schema=public` |
| `PORT` | порт API | `3000` |
| `JWT_SECRET` | секрет подписи JWT (≥ 32 символов) | случайная строка |
| `JWT_EXPIRES_IN` | срок жизни токена | `1h` |
| `NODE_ENV` | режим работы | `development` |

### 5. Подготовка Prisma и базы

```bash
npx prisma migrate deploy   # создаёт таблицы по миграциям из prisma/migrations
npx prisma generate         # генерирует Prisma Client
npm run seed                # загружает тестовые данные
```

Просмотр данных в браузере: `npx prisma studio`.

### 6. Запуск

```bash
npm run dev     # режим разработки с автоперезапуском
npm start       # обычный запуск
```

Проверка: `GET http://localhost:3000/api/health` → `{"status":"ok", ...}`. Сайт: откройте в браузере **http://localhost:3000**.

## Тестовые учётные записи

Создаются командой `npm run seed` (учебные пароли, только для локальной базы):

| Роль | Email | Пароль |
|---|---|---|
| ADMIN | admin@esports.local | Admin12345 |
| USER | player1@esports.local … player8@esports.local | User12345 |

Тестовые данные: 9 пользователей, 4 игры (CS2, Dota 2, Valorant, EA Sports FC 25), 8 турниров во всех статусах (`REGISTRATION_OPEN`, `ONGOING`, `FINISHED`, `DRAFT`, `CANCELLED`), 19 заявок, 12 результатов. Первые три турнира (id 1–3) используются в примерах запросов ниже.

## Роли и матрица доступа

- **guest** — неаутентифицированный клиент (без заголовка Authorization);
- **user** — зарегистрированный игрок (роль `USER`, назначается при публичной регистрации);
- **admin** — организатор турниров (роль `ADMIN`; назначается только другим администратором или через seed).

| Endpoint | guest | user | admin |
|---|:-:|:-:|:-:|
| `POST /api/auth/register`, `POST /api/auth/login` | ✅ | ✅ | ✅ |
| `GET /api/auth/me` | ❌ 401 | ✅ | ✅ |
| `GET /api/games`, `GET /api/games/:id` | ✅ | ✅ | ✅ |
| `POST/PATCH/DELETE /api/games...` | ❌ 401 | ❌ 403 | ✅ |
| `GET /api/tournaments`, `GET /api/tournaments/:id` | ✅ | ✅ | ✅ |
| `GET /api/tournaments/:id/participants`, `/results` | ✅ | ✅ | ✅ |
| `POST/PATCH/DELETE /api/tournaments...` | ❌ 401 | ❌ 403 | ✅ |
| `POST /api/tournaments/:id/registrations` | ❌ 401 | ✅ (за себя) | ✅ (за себя) |
| `GET /api/registrations/my` | ❌ 401 | ✅ свои | ✅ свои |
| `DELETE /api/registrations/:id` | ❌ 401 | ✅ только свою, пока открыта регистрация | ✅ любую |
| `GET /api/registrations` | ❌ 401 | ❌ 403 | ✅ |
| `PATCH /api/registrations/:id/status` | ❌ 401 | ❌ 403 | ✅ |
| `PUT/DELETE /api/registrations/:id/result` | ❌ 401 | ❌ 403 | ✅ |
| `GET /api/users`, `PATCH /api/users/:id/role` | ❌ 401 | ❌ 403 | ✅ |

Правила проверки JWT:

1. Токен передаётся в заголовке `Authorization: Bearer <accessToken>`.
2. `requireAuth` проверяет подпись и срок действия (`jwt.verify`, только HS256), затем загружает пользователя из БД — роль берётся из базы, поэтому её изменение действует сразу.
3. `requireRole('ADMIN')` возвращает 403, если роль не подходит.
4. Владелец заявки всегда определяется по `req.user.id`; поле `userId` в теле запроса запрещено схемой (400).

## Формат ответов и ошибок

Успешный ответ с данными: `{ "data": ... }` (список турниров дополнительно содержит `meta` с пагинацией). Успешное удаление — `204 No Content` без тела.

Ошибка всегда имеет вид:

```json
{
  "error": {
    "status": 400,
    "message": "Ошибка валидации входных данных",
    "details": [ { "field": "title", "message": "Название должно содержать не менее 3 символов" } ]
  }
}
```

| Код | Когда возвращается |
|---|---|
| 200 OK | успешное чтение или изменение |
| 201 Created | ресурс создан |
| 204 No Content | ресурс удалён |
| 400 Bad Request | ошибка валидации, некорректный JSON, лишние поля, несуществующая связанная игра |
| 401 Unauthorized | нет токена, токен недействителен или просрочен, неверный email/пароль |
| 403 Forbidden | недостаточно прав (роль или чужой ресурс) |
| 404 Not Found | ресурс или маршрут не найден |
| 409 Conflict | дубликат (email, заявка, никнейм), закрыта регистрация, нет мест, занятое место, удаление связанной записи |
| 500 Internal Server Error | непредвиденная ошибка (детали только в логе сервера) |

## Документация endpoint-ов

Базовый URL: `http://localhost:3000/api`. Все тела запросов и ответов — JSON (`Content-Type: application/json`). В примерах токен условный: `eyJhbGciOiJIUzI1NiIs...`.

### Служебный

#### `GET /api/health`
Проверка работоспособности. Доступ: все.
Ответ `200`: `{ "status": "ok", "time": "2026-12-07T12:43:01.722Z" }`

---

### Аутентификация

#### `POST /api/auth/register` — регистрация
Доступ: guest. Роль всегда `USER`; попытка передать `role` → 400.

| Поле | Тип | Правила |
|---|---|---|
| email | string | корректный email, уникальный |
| name | string | 2–100 символов |
| password | string | 8–72 символа, минимум одна буква и одна цифра |

Request:
```json
{ "email": "artem@example.com", "name": "Артём", "password": "Qwerty123" }
```
Response `201`:
```json
{
  "user": { "id": 6, "email": "artem@example.com", "name": "Артём", "role": "USER", "createdAt": "2026-12-07T12:43:01.810Z" },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "tokenType": "Bearer",
  "expiresIn": "1h"
}
```
Ошибки: `400` — валидация или лишние поля; `409` — email уже зарегистрирован.

#### `POST /api/auth/login` — вход
Доступ: guest.

Request:
```json
{ "email": "admin@esports.local", "password": "Admin12345" }
```
Response `200`:
```json
{
  "user": { "id": 1, "email": "admin@esports.local", "name": "Главный администратор", "role": "ADMIN", "createdAt": "2026-12-07T12:42:59.630Z" },
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "tokenType": "Bearer",
  "expiresIn": "1h"
}
```
Ошибки: `400` — валидация; `401` — `{"error":{"status":401,"message":"Неверный email или пароль"}}`.

#### `GET /api/auth/me` — профиль текущего пользователя
Доступ: user, admin. Заголовок: `Authorization: Bearer <accessToken>`.

Response `200`:
```json
{ "data": { "id": 6, "email": "artem@example.com", "name": "Артём", "role": "USER", "createdAt": "2026-12-07T12:43:01.810Z", "_count": { "registrations": 0 } } }
```
Ошибки: `401` — нет токена / токен недействителен.

---

### Игры (дисциплины)

#### `GET /api/games` — список игр
Доступ: все. Response `200`:
```json
{ "data": [ { "id": 1, "title": "Counter-Strike 2", "genre": "Тактический шутер", "createdAt": "...", "_count": { "tournaments": 1 } } ] }
```

#### `GET /api/games/:id` — игра с её турнирами (связанный запрос)
Доступ: все. Параметр `id` — целое > 0.

Response `200`:
```json
{
  "data": {
    "id": 1, "title": "Counter-Strike 2", "genre": "Тактический шутер", "createdAt": "...",
    "tournaments": [ { "id": 1, "title": "Almaty Winter Cup 2026", "status": "REGISTRATION_OPEN", "startDate": "2026-12-20T10:00:00.000Z", "maxParticipants": 16 } ]
  }
}
```
Ошибки: `400` — некорректный id; `404` — игра не найдена.

#### `POST /api/games` — создать игру
Доступ: admin. Заголовок `Authorization: Bearer <accessToken>`.

Request: `{ "title": "Mortal Kombat 1", "genre": "Файтинг" }`
Response `201`: `{ "data": { "id": 5, "title": "Mortal Kombat 1", "genre": "Файтинг", "createdAt": "..." } }`
Ошибки: `400`, `401`, `403`, `409` — игра с таким названием существует.

#### `PATCH /api/games/:id` — изменить игру
Доступ: admin. Request (любое подмножество полей): `{ "genre": "Файтинг (2D)" }`
Response `200`: `{ "data": { "id": 5, "title": "Mortal Kombat 1", "genre": "Файтинг (2D)", "createdAt": "..." } }`
Ошибки: `400`, `401`, `403`, `404`, `409`.

#### `DELETE /api/games/:id` — удалить игру
Доступ: admin. Response `204`.
Ошибки: `401`, `403`, `404`, `409` — `{"error":{"status":409,"message":"Нельзя удалить игру, по которой существуют турниры"}}`.

---

### Турниры (основная сущность, полный CRUD)

Поля турнира:

| Поле | Тип | Правила |
|---|---|---|
| title | string | 3–150 символов, обязательное |
| description | string \| null | до 2000 символов |
| gameId | integer | id существующей игры, обязательное |
| startDate | ISO-дата | обязательное |
| endDate | ISO-дата \| null | не раньше startDate |
| maxParticipants | integer | 2–1024, обязательное |
| prizePool | integer | ≥ 0, по умолчанию 0 |
| status | enum | `DRAFT` (по умолчанию), `REGISTRATION_OPEN`, `ONGOING`, `FINISHED`, `CANCELLED` |

#### `GET /api/tournaments` — список турниров
Доступ: все. Query-параметры (необязательные): `status`, `gameId`, `search` (поиск по названию), `page` (по умолчанию 1), `limit` (1–100, по умолчанию 20).

Пример: `GET /api/tournaments?status=REGISTRATION_OPEN&limit=5`

Response `200`:
```json
{
  "data": [
    {
      "id": 1, "title": "Almaty Winter Cup 2026", "description": "Открытый турнир 1v1 по Counter-Strike 2 (aim-карты)",
      "gameId": 1, "organizerId": 1, "startDate": "2026-12-20T10:00:00.000Z", "endDate": "2026-12-21T18:00:00.000Z",
      "maxParticipants": 16, "prizePool": 300000, "status": "REGISTRATION_OPEN",
      "createdAt": "...", "updatedAt": "...",
      "game": { "id": 1, "title": "Counter-Strike 2", "genre": "Тактический шутер" },
      "organizer": { "id": 1, "name": "Главный администратор" },
      "approvedParticipants": 1
    }
  ],
  "meta": { "page": 1, "limit": 5, "total": 1, "pages": 1 }
}
```
Ошибки: `400` — неверные параметры (например, `status=UNKNOWN`).

#### `GET /api/tournaments/:id` — турнир по ID
Доступ: все. Response `200`: `{ "data": { ...тот же формат, что элемент списка... } }`
Ошибки: `400` — некорректный id; `404` — `{"error":{"status":404,"message":"Турнир не найден"}}`.

#### `POST /api/tournaments` — создать турнир
Доступ: admin. Организатор (`organizerId`) берётся из токена.

Request:
```json
{
  "title": "Astana Dota Showdown",
  "description": "Турнир 1v1 по Dota 2",
  "gameId": 2,
  "startDate": "2027-02-01T10:00:00Z",
  "endDate": "2027-02-02T18:00:00Z",
  "maxParticipants": 8,
  "prizePool": 200000,
  "status": "REGISTRATION_OPEN"
}
```
Response `201`:
```json
{
  "data": {
    "id": 4, "title": "Astana Dota Showdown", "description": "Турнир 1v1 по Dota 2", "gameId": 2, "organizerId": 1,
    "startDate": "2027-02-01T10:00:00.000Z", "endDate": "2027-02-02T18:00:00.000Z", "maxParticipants": 8,
    "prizePool": 200000, "status": "REGISTRATION_OPEN", "createdAt": "...", "updatedAt": "...",
    "game": { "id": 2, "title": "Dota 2", "genre": "MOBA" },
    "organizer": { "id": 1, "name": "Главный администратор" },
    "approvedParticipants": 0
  }
}
```
Ошибки: `400` — валидация или несуществующая игра; `401` — без токена; `403` — роль USER.

Пример ответа 400:
```json
{ "error": { "status": 400, "message": "Ошибка валидации входных данных", "details": [
  { "field": "title", "message": "Название должно содержать не менее 3 символов" },
  { "field": "startDate", "message": "Некорректная дата начала" },
  { "field": "maxParticipants", "message": "Минимум 2 участника" } ] } }
```

#### `PATCH /api/tournaments/:id` — изменить турнир
Доступ: admin. Передаются только изменяемые поля. Смена статуса — тоже через PATCH.

Request: `{ "prizePool": 250000 }` или `{ "status": "ONGOING" }`
Response `200`: `{ "data": { ...турнир с изменёнными полями... } }`
Ошибки: `400` — валидация / дата окончания раньше начала; `401`; `403`; `404`; `409` — лимит участников меньше числа подтверждённых заявок.

#### `DELETE /api/tournaments/:id` — удалить турнир
Доступ: admin. Заявки и результаты удаляются каскадно. Response `204`.
Ошибки: `401`, `403`, `404`.

#### `GET /api/tournaments/:id/participants` — подтверждённые участники
Доступ: все. Email участников не раскрывается.
Response `200`:
```json
{ "data": [ { "id": 7, "nickname": "Rass_Art", "createdAt": "...", "user": { "id": 6, "name": "Артём" } } ] }
```
Ошибки: `404`.

#### `GET /api/tournaments/:id/results` — турнирная таблица
Доступ: все. Сортировка по месту.
Response `200`:
```json
{
  "data": {
    "tournament": { "id": 2, "title": "Hexlet College Dota 2 League", "status": "FINISHED", "game": { "id": 2, "title": "Dota 2", "genre": "MOBA" } },
    "standings": [
      { "place": 1, "points": 12, "wins": 4, "losses": 0, "registrationId": 3, "nickname": "AliKhan", "player": { "id": 2, "name": "Алихан Серикович" } },
      { "place": 2, "points": 9, "wins": 3, "losses": 1, "registrationId": 4, "nickname": "D1ma_Kim", "player": { "id": 3, "name": "Дмитрий Ким" } }
    ]
  }
}
```
Ошибки: `404`.

---

### Заявки на участие

#### `POST /api/tournaments/:id/registrations` — подать заявку
Доступ: user, admin. Владелец заявки — текущий пользователь из JWT. Поле `userId` в теле запрещено.

Request: `{ "nickname": "Rass_Art" }` (2–50 символов: буквы, цифры, пробел, `_ . -`)
Response `201`:
```json
{
  "data": {
    "id": 7, "tournamentId": 4, "userId": 6, "nickname": "Rass_Art", "status": "PENDING",
    "createdAt": "...", "updatedAt": "...",
    "tournament": { "id": 4, "title": "Astana Dota Showdown", "status": "REGISTRATION_OPEN", "startDate": "2027-02-01T10:00:00.000Z", "game": { "id": 2, "title": "Dota 2" } },
    "result": null
  }
}
```
Ошибки: `400` — валидация; `401`; `404` — турнир не найден; `409` — повторная заявка / никнейм занят / регистрация закрыта / нет свободных мест.

#### `GET /api/registrations/my` — мои заявки
Доступ: user, admin. Response `200`: `{ "data": [ { ...заявка с tournament и result... } ] }`

#### `DELETE /api/registrations/:id` — отменить заявку
Доступ: user (только свою и только при статусе турнира `REGISTRATION_OPEN`), admin (любую). Response `204`.
Ошибки: `401`; `403` — `{"error":{"status":403,"message":"Можно отменить только собственную заявку"}}`; `404`; `409` — регистрация уже закрыта.

#### `GET /api/registrations` — все заявки
Доступ: admin. Query: `tournamentId`, `status` (`PENDING` / `APPROVED` / `REJECTED`).
Response `200`: `{ "data": [ { ...заявка..., "user": { "id": 6, "email": "artem@example.com", "name": "Артём", "role": "USER", "createdAt": "..." } } ] }`
Ошибки: `401`, `403`.

#### `PATCH /api/registrations/:id/status` — подтвердить / отклонить заявку
Доступ: admin. Request: `{ "status": "APPROVED" }`
Response `200`: `{ "data": { "id": 7, "status": "APPROVED", ... } }`
Ошибки: `400`, `401`, `403`, `404`, `409` — достигнут лимит подтверждённых участников или у заявки уже есть результат.

---

### Результаты

#### `PUT /api/registrations/:id/result` — внести или изменить результат
Доступ: admin. Только для подтверждённой заявки и турнира в статусе `ONGOING` или `FINISHED`.

| Поле | Тип | Правила |
|---|---|---|
| place | integer | ≥ 1, не больше maxParticipants, уникально в турнире |
| points, wins, losses | integer | ≥ 0, по умолчанию 0 |

Request: `{ "place": 1, "points": 9, "wins": 3, "losses": 0 }`
Response `201` (создан) или `200` (обновлён):
```json
{ "data": { "id": 5, "registrationId": 7, "place": 1, "points": 9, "wins": 3, "losses": 0, "createdAt": "...", "updatedAt": "...", "registration": { "id": 7, "nickname": "Rass_Art", "tournamentId": 4 } } }
```
Ошибки: `400`; `401`; `403`; `404`; `409` — турнир не начат, заявка не подтверждена, место уже занято.

#### `DELETE /api/registrations/:id/result` — удалить результат
Доступ: admin. Response `204`. Ошибки: `401`, `403`, `404`.

---

### Пользователи (администрирование)

#### `GET /api/users` — список пользователей
Доступ: admin. `passwordHash` не возвращается.
Response `200`: `{ "data": [ { "id": 1, "email": "admin@esports.local", "name": "Главный администратор", "role": "ADMIN", "createdAt": "...", "_count": { "registrations": 0 } } ] }`

#### `PATCH /api/users/:id/role` — изменить роль
Доступ: admin. Свою роль изменить нельзя (400).
Request: `{ "role": "ADMIN" }`
Response `200`: `{ "data": { "id": 6, "email": "artem@example.com", "name": "Артём", "role": "ADMIN", "createdAt": "..." } }`
Ошибки: `400`, `401`, `403`, `404`.

## Тестирование

### Автоматические тесты

```bash
npm run seed   # подготовить тестовые данные (нужен администратор admin@esports.local)
npm test
```

37 интеграционных тестов (node:test + Supertest) проверяют: регистрацию, вход, JWT, попытку назначить себе admin, полный CRUD турниров, связанные выборки, заявки и лимит мест, учёт результатов, коды 400/401/403/404/409, каскадное удаление и отсутствие `passwordHash` в ответах. Тесты создают собственные данные и удаляют их после выполнения.

### Ручная проверка

Файл `requests.http` содержит готовую последовательность запросов для расширения VS Code «REST Client» (или их можно повторить в Postman). Демонстрационный сценарий для защиты:

1. `POST /api/auth/login` под администратором и под игроком — получить два токена.
2. `POST /api/tournaments` без токена → **401**.
3. `POST /api/tournaments` с токеном игрока → **403**.
4. `POST /api/tournaments` с токеном администратора → **201**.
5. `GET /api/tournaments/4` → 200, `PATCH` → 200, `DELETE` → 204.
6. Игрок подаёт заявку, администратор подтверждает её, переводит турнир в `ONGOING` и вносит результат; `GET /api/tournaments/:id/results` показывает таблицу.

## Безопасность

- пароли хешируются Argon2id (memoryCost 19 МиБ, timeCost 2) — параметры по рекомендации OWASP;
- `passwordHash` исключается из всех ответов (явные наборы полей `select`);
- публичная регистрация назначает только роль `USER`, лишние поля отклоняются строгими схемами;
- владелец заявки определяется только по `req.user.id`;
- секреты хранятся в `.env`, который исключён из репозитория (`.gitignore`); в репозиторий попадает только `.env.example`;
- Helmet устанавливает защитные HTTP-заголовки, размер тела ограничен 100 КБ;
- текст внутренних ошибок не передаётся клиенту в режиме production.

## Лицензия

MIT. Учебный проект.
