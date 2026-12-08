import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { config } from '../config/env.js';
import { HttpError } from '../utils/HttpError.js';
import { publicUserSelect } from '../utils/selects.js';

/** Параметры Argon2id (рекомендации OWASP) */
const ARGON2_OPTIONS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };

function signAccessToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: config.jwtExpiresIn,
  });
}

/** Публичная регистрация: роль всегда USER, даже если клиент пытается передать другую */
export async function register({ email, name, password }) {
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    throw HttpError.conflict('Пользователь с таким email уже зарегистрирован');
  }

  const passwordHash = await argon2.hash(password, ARGON2_OPTIONS);
  const user = await prisma.user.create({
    data: { email, name, passwordHash, role: 'USER' },
    select: publicUserSelect,
  });

  return { user, accessToken: signAccessToken(user), tokenType: 'Bearer', expiresIn: config.jwtExpiresIn };
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Одинаковое сообщение для неверного email и пароля: не раскрываем, какие учётные записи существуют
  const valid = user ? await argon2.verify(user.passwordHash, password) : false;
  if (!valid) {
    throw HttpError.unauthorized('Неверный email или пароль');
  }

  // passwordHash не включается в ответ
  return {
    user: { id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt },
    accessToken: signAccessToken(user),
    tokenType: 'Bearer',
    expiresIn: config.jwtExpiresIn,
  };
}

export async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { ...publicUserSelect, _count: { select: { registrations: true } } },
  });
  if (!user) throw HttpError.notFound('Пользователь не найден');
  return user;
}
