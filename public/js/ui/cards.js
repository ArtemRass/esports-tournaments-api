// Повторяющиеся блоки: карточка турнира, строка расписания, заполненность мест,
// плитка игры и карточка с цифрой
import { esc, dateParts, formatDate, money, statusBadge } from '../dom.js';
import { gameArt } from './art.js';

/** Полоса «занято мест» */
export function seats(t) {
  const percent = Math.min(100, Math.round((t.approvedParticipants / t.maxParticipants) * 100));
  return `<div class="seats">
    <span>Участники: ${t.approvedParticipants} из ${t.maxParticipants}</span>
    <div class="seats-bar" role="img" aria-label="Занято ${percent}% мест"><i style="width:${percent}%"></i></div>
  </div>`;
}

/** Карточка турнира с обложкой игры */
export function tournamentCard(t) {
  return `<a class="card" href="#/tournaments/${t.id}">
    <div class="card-art">${gameArt(t.game)}${statusBadge(t.status)}</div>
    <div class="card-body">
      <h3>${esc(t.title)}</h3>
      <div class="card-meta"><span>${formatDate(t.startDate, false)}</span><span>Призовые <b>${money(t.prizePool)}</b></span></div>
      ${seats(t)}
    </div>
  </a>`;
}

/** Строка расписания: дата, обложка, название и призовые */
export function boardItem(t) {
  const { day, month } = dateParts(t.startDate);
  return `<li><a class="board-item" href="#/tournaments/${t.id}">
    <div class="date"><span class="date-day">${day}</span><span class="date-month">${month}</span></div>
    <div class="board-thumb">${gameArt(t.game, '')}</div>
    <div class="board-main">
      <h3>${esc(t.title)}</h3>
      <span class="player">${esc(t.game.title)}, ${t.approvedParticipants} из ${t.maxParticipants} участников</span>
    </div>
    <div class="board-side">${statusBadge(t.status)}<b>${money(t.prizePool)}</b></div>
  </a></li>`;
}

/** Плитка игры со ссылкой на её турниры */
export function gameTile(g) {
  return `<a class="game-tile" href="#/tournaments?game=${g.id}">${gameArt(g, '')}
    <span class="game-tile-text"><strong>${esc(g.title)}</strong><span>${g._count.tournaments} турн.</span></span></a>`;
}

/** Карточка с цифрой: иконка, значение и подпись */
export function stat(href, icon, color, value, label) {
  return `<a class="stat" href="${href}">
    <span class="stat-icon" style="color:${color};background:${color}1f">${icon}</span>
    <strong>${value}</strong><span>${label}</span>
  </a>`;
}

/** Инициалы для круглого аватара */
export const initials = (name) =>
  name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
