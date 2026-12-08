// Небольшие помощники для вывода HTML и сообщений

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Экранирует значение перед вставкой в HTML */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

export function dateParts(iso) {
  const d = new Date(iso);
  return { day: d.getDate(), month: `${MONTHS[d.getMonth()]} ${d.getFullYear()}` };
}

export function formatDate(iso, withTime = true) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withTime && { hour: '2-digit', minute: '2-digit' }),
  });
}

export const money = (n) => `${Number(n).toLocaleString('ru-RU')} ₸`;

export const TOURNAMENT_STATUS = {
  DRAFT: 'Черновик',
  REGISTRATION_OPEN: 'Идёт набор',
  ONGOING: 'Идёт турнир',
  FINISHED: 'Завершён',
  CANCELLED: 'Отменён',
};

export const REGISTRATION_STATUS = {
  PENDING: 'На рассмотрении',
  APPROVED: 'Подтверждена',
  REJECTED: 'Отклонена',
};

/** Пункты выпадающего списка статусов турнира */
export const statusOptions = (selected) =>
  Object.entries(TOURNAMENT_STATUS)
    .map(([value, label]) => `<option value="${value}"${value === selected ? ' selected' : ''}>${label}</option>`)
    .join('');

export const statusBadge = (status, labels = TOURNAMENT_STATUS) =>
  `<span class="status status-${esc(status)}">${esc(labels[status] ?? status)}</span>`;

let toastTimer;
export function toast(message, isError = false) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.toggle('error', isError);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

/** Текст ошибки API с перечнем неверных полей */
export function errorHtml(err) {
  const details = (err.details ?? [])
    .map((d) => `<li>${d.field ? `${esc(d.field)}: ` : ''}${esc(d.message)}</li>`)
    .join('');
  return `<div class="form-error" role="alert">${esc(err.message)}${details ? `<ul>${details}</ul>` : ''}</div>`;
}

export const emptyState = (text, action = '') => `<div class="empty"><p>${esc(text)}</p>${action}</div>`;

/** Собирает значения формы в объект */
export const formData = (form) => Object.fromEntries(new FormData(form).entries());
