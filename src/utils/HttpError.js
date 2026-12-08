/**
 * Ошибка уровня HTTP: хранит код статуса и сообщение для клиента.
 * Бросается из сервисов и middleware, обрабатывается в errorHandler.
 */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }

  static badRequest(message = 'Некорректный запрос', details) {
    return new HttpError(400, message, details);
  }

  static unauthorized(message = 'Требуется аутентификация') {
    return new HttpError(401, message);
  }

  static forbidden(message = 'Недостаточно прав для выполнения операции') {
    return new HttpError(403, message);
  }

  static notFound(message = 'Ресурс не найден') {
    return new HttpError(404, message);
  }

  static conflict(message = 'Конфликт данных') {
    return new HttpError(409, message);
  }
}
