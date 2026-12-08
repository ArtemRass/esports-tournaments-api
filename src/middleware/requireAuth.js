import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/HttpError.js';

/**
 * Проверяет заголовок Authorization: Bearer <accessToken>.
 * При успехе помещает подтверждённые данные пользователя в req.user.
 */
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw HttpError.unauthorized('Отсутствует токен доступа');
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw HttpError.unauthorized('Недействительный или просроченный токен');
  }

  // Роль берётся из БД, а не только из токена: изменение роли действует сразу
  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, email: true, name: true, role: true },
  });
  if (!user) {
    throw HttpError.unauthorized('Пользователь токена не найден');
  }

  req.user = user;
  next();
}
