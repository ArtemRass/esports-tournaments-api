// Расписание: все турниры с фильтрами по статусу, игре и названию
import { api } from '../api.js';
import { $, $$, esc, emptyState, TOURNAMENT_STATUS } from '../dom.js';
import { boardItem, tournamentCard } from '../ui/cards.js';

const FILTERS = [
  ['', 'Все'],
  ['REGISTRATION_OPEN', TOURNAMENT_STATUS.REGISTRATION_OPEN],
  ['ONGOING', TOURNAMENT_STATUS.ONGOING],
  ['FINISHED', TOURNAMENT_STATUS.FINISHED],
  ['DRAFT', 'Скоро'],
];

function resultsHtml(list, view) {
  if (!list.length) {
    return emptyState('Под эти условия турниров нет. Попробуйте сбросить фильтры.', '<button class="btn" type="button" id="reset">Сбросить фильтры</button>');
  }
  if (view === 'cards') return `<div class="cards">${list.map(tournamentCard).join('')}</div>`;
  return `<ul class="board">${list.map(boardItem).join('')}</ul>`;
}

export async function scheduleView(main, _params, query) {
  const [{ data: games }, { data: tournaments }] = await Promise.all([
    api.get('/games'),
    api.get('/tournaments?limit=100'),
  ]);
  const state = {
    status: query.get('status') ?? '',
    game: query.get('game') ?? '',
    q: query.get('q') ?? '',
    view: query.get('view') ?? 'list',
  };

  main.innerHTML = `
    <div class="page-head">
      <h1>Расписание турниров</h1>
      <p>Нажмите на турнир, чтобы увидеть участников, таблицу и подать заявку.</p>
    </div>
    <div class="toolbar">
      <div class="filters" role="group" aria-label="Статус турнира">
        ${FILTERS.map(([value, label]) => `<button class="chip" type="button" data-status="${value}">${label}</button>`).join('')}
      </div>
      <div class="search">
        <label class="sr-only" for="game-filter">Игра</label>
        <select id="game-filter">
          <option value="">Все игры</option>
          ${games.map((g) => `<option value="${g.id}">${esc(g.title)}</option>`).join('')}
        </select>
        <label class="sr-only" for="search">Поиск по названию</label>
        <input id="search" type="search" placeholder="Поиск по названию" value="${esc(state.q)}">
        <div class="filters" role="group" aria-label="Вид">
          <button class="chip" type="button" data-view="list">Список</button>
          <button class="chip" type="button" data-view="cards">Карточки</button>
        </div>
      </div>
    </div>
    <div id="results"></div>`;

  $('#game-filter', main).value = state.game;

  function update() {
    const q = state.q.trim().toLowerCase();
    const list = tournaments.filter((t) =>
      (!state.status || t.status === state.status)
      && (!state.game || t.gameId === Number(state.game))
      && (!q || t.title.toLowerCase().includes(q)));

    $$('[data-status]', main).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.status === state.status)));
    $$('[data-view]', main).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
    $('#results', main).innerHTML = resultsHtml(list, state.view);

    $('#reset', main)?.addEventListener('click', () => {
      Object.assign(state, { status: '', game: '', q: '' });
      $('#game-filter', main).value = '';
      $('#search', main).value = '';
      update();
    });
    // Фильтры сохраняются в адресе, чтобы ссылкой можно было поделиться
    const params = new URLSearchParams(Object.entries(state).filter(([k, v]) => v && !(k === 'view' && v === 'list')));
    history.replaceState(null, '', `#/tournaments${params.size ? `?${params}` : ''}`);
  }

  $$('[data-status]', main).forEach((b) => b.addEventListener('click', () => { state.status = b.dataset.status; update(); }));
  $$('[data-view]', main).forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.view; update(); }));
  $('#game-filter', main).addEventListener('change', (e) => { state.game = e.target.value; update(); });
  $('#search', main).addEventListener('input', (e) => { state.q = e.target.value; update(); });
  update();
}
