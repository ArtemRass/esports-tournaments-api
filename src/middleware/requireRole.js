import { HttpError } from '../utils/HttpError.js';

/**
 * Фабрика middleware для проверки роли.
 * Используется строго после requireAuth: requireRole('ADMIN').
 */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      throw HttpError.unauthorized();
    }
    if (!roles.includes(req.user.role)) {
      throw HttpError.forbidden();
    }
    next();
  };
}
