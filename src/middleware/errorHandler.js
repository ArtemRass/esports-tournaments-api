import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { HttpError } from '../utils/HttpError.js';
import { config } from '../config/env.js';

/** Понятный текст для нарушения уникальности (P2002) по списку полей */
function duplicateMessage(fields) {
  const key = fields.join(',');
  if (key.includes('nickname')) return 'Этот никнейм уже занят в турнире. Выберите другой.';
  if (key.includes('user_id') || key.includes('userId')) return 'Вы уже подали заявку на этот турнир.';
  if (key.includes('email')) return 'Пользователь с таким email уже зарегистрирован.';
  if (key.includes('title')) return 'Игра с таким названием уже есть.';
  return `Запись с таким значением уже существует (${key})`;
}

/**
 * Централизованная обработка ошибок.
 * Приводит любые ошибки к единому JSON-формату: { error: { status, message, details? } }.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = 500;
  let message = 'Внутренняя ошибка сервера';
  let details;

  if (err instanceof HttpError) {
    ({ status, message, details } = err);
  } else if (err instanceof ZodError) {
    status = 400;
    message = 'Ошибка валидации входных данных';
    details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Тело запроса содержит некорректный JSON';
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      status = 409;
      message = duplicateMessage([].concat(err.meta?.target ?? []));
    } else if (err.code === 'P2025') {
      status = 404;
      message = 'Запись не найдена';
    } else if (err.code === 'P2003') {
      status = 409;
      message = 'Операция нарушает связь между записями (внешний ключ)';
    }
  }

  if (status === 500) {
    // Подробности пишутся только в лог сервера, клиенту не раскрываются
    console.error(err);
  }

  const body = { error: { status, message } };
  if (details) body.error.details = details;
  if (status === 500 && config.nodeEnv === 'development') body.error.debug = err.message;

  res.status(status).json(body);
}
