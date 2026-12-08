import { HttpError } from '../utils/HttpError.js';

export function notFound(req, res, next) {
  next(HttpError.notFound(`Маршрут ${req.method} ${req.originalUrl} не найден`));
}
