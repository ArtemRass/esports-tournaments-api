import 'dotenv/config';

/**
 * Централизованная конфигурация приложения.
 * Значения читаются из переменных окружения (файл .env не публикуется в репозитории).
 */
const required = ['DATABASE_URL', 'JWT_SECRET'];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Не задана обязательная переменная окружения ${key}. См. файл .env.example`);
  }
}

if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET должен содержать не менее 32 символов');
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
};
