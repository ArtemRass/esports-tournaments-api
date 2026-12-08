// Общий обработчик действий пользователя: запрос к API, сообщение и перерисовка страницы
import { toast } from './dom.js';
import { render } from './app.js';

const showErrorToast = (err) => toast(err.message, true);

/**
 * Выполняет запрос к API. При успехе показывает сообщение и перерисовывает
 * текущую страницу, при ошибке вызывает onError (по умолчанию — красное сообщение).
 */
export async function runAction(action, successMessage, onError = showErrorToast) {
  try {
    await action();
    toast(successMessage);
    render();
  } catch (err) {
    onError(err);
  }
}
