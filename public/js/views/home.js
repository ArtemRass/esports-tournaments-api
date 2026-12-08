// Обзор: приветствие, цифры, открытые турниры, лидеры, игры и мировая сцена
import { api, session } from '../api.js';
import { $, esc, money, emptyState } from '../dom.js';
import { gameArt, heroArt, stepIcons } from '../ui/art.js';
import { tournamentCard, boardItem, gameTile, stat, initials } from '../ui/cards.js';
import { icons } from '../ui/icons.js';
import { openAuth } from '../ui/modal.js';
import { WORLD_EVENTS } from '../data/world.js';

/** Лучшие игроки по сумме очков во всех завершённых турнирах */
async function topPlayers(tournaments) {
  const finished = tournaments.filter((t) => t.status === 'FINISHED');
  const boards = await Promise.all(finished.map((t) => api.get(`/tournaments/${t.id}/results`)));
  const totals = new Map();
  for (const { data } of boards) {
    for (const s of data.standings) {
      const row = totals.get(s.player.name) ?? { name: s.player.name, nickname: s.nickname, points: 0, wins: 0 };
      row.points += s.points;
      row.wins += s.place === 1 ? 1 : 0;
      totals.set(s.player.name, row);
    }
  }
  return [...totals.values()].sort((a, b) => b.points - a.points).slice(0, 5);
}

function leaderList(leaders) {
  if (!leaders.length) return emptyState('Лидеры появятся после первого завершённого турнира.');
  return `<ol class="people leaders">${leaders
    .map((p) => `<li><span class="avatar" aria-hidden="true">${esc(initials(p.name))}</span>
      <span class="who"><span class="nick">${esc(p.nickname)}</span><span>${esc(p.name)}${p.wins ? `, побед: ${p.wins}` : ''}</span></span>
      <span class="score">${p.points} очк.</span></li>`)
    .join('')}</ol>`;
}

function worldTeaser() {
  return `<div class="world-teaser">${WORLD_EVENTS.slice(0, 4)
    .map((e) => `<a href="#/world#${e.id}">
      <span class="thumb">${gameArt(e, '')}</span>
      <span><strong>${esc(e.title)}</strong><small>${e.live ? 'Идёт сейчас' : esc(e.result[0][1])}</small></span>
    </a>`)
    .join('')}</div>`;
}

export async function homeView(main) {
  const [{ data: games }, { data: tournaments }] = await Promise.all([
    api.get('/games'),
    api.get('/tournaments?limit=100'),
  ]);
  const leaders = await topPlayers(tournaments);

  const active = tournaments.filter((t) => ['REGISTRATION_OPEN', 'ONGOING'].includes(t.status));
  const upcoming = tournaments.filter((t) => t.status !== 'FINISHED' && t.status !== 'CANCELLED').slice(0, 5);
  const players = tournaments.reduce((sum, t) => sum + t.approvedParticipants, 0);
  const prize = tournaments.reduce((sum, t) => sum + Number(t.prizePool), 0);
  const live = WORLD_EVENTS.filter((e) => e.live);
  const openCount = tournaments.filter((t) => t.status === 'REGISTRATION_OPEN').length;

  main.innerHTML = `
    <section class="hero-home">
      <div class="stack">
        <h1>Турниры по киберспорту в одном лобби</h1>
        <p>Выберите турнир, подайте заявку с игровым никнеймом и следите за таблицей результатов. Открытых регистраций сейчас: ${openCount}.</p>
        <div class="row">
          <a class="btn btn-primary" href="#/tournaments">Выбрать турнир</a>
          ${session.user
            ? '<a class="btn" href="#/my">Мои заявки</a>'
            : '<button class="btn" type="button" id="hero-join">Создать аккаунт</button>'}
        </div>
        <div class="live-strip">${live
          .map((e) => `<a href="#/world#${e.id}"><span class="live-dot" aria-hidden="true"></span>Сейчас идёт: ${esc(e.title)}</a>`)
          .join('')}</div>
      </div>
      <div class="hero-art">${heroArt()}</div>
    </section>

    <div class="stats">
      ${stat('#/tournaments', icons.calendar, '#f5b13d', tournaments.length, 'Турниров в расписании')}
      ${stat('#/games', icons.gamepad, '#4cc3d9', games.length, 'Игр')}
      ${stat('#/tournaments?status=REGISTRATION_OPEN', icons.users, '#3ecf8e', players, 'Подтверждённых участников')}
      ${stat('#/tournaments', icons.coins, '#f06b6b', money(prize), 'Призовой фонд всех турниров')}
    </div>

    <section class="section" aria-labelledby="open-now">
      <div class="section-head"><h2 id="open-now">Идёт набор участников</h2><a href="#/tournaments">Всё расписание</a></div>
      ${active.length
        ? `<div class="cards">${active.map(tournamentCard).join('')}</div>`
        : emptyState('Сейчас нет турниров с открытой регистрацией.')}
    </section>

    <div class="dash-2 section">
      <section class="stack" aria-labelledby="soon">
        <div class="section-head"><h2 id="soon">Ближайшие турниры</h2><a href="#/tournaments">Открыть расписание</a></div>
        ${upcoming.length ? `<ul class="board">${upcoming.map(boardItem).join('')}</ul>` : emptyState('Новых турниров пока нет.')}
      </section>
      <div class="stack">
        <section class="table-card" aria-labelledby="leaders">
          <h2 id="leaders">Лучшие игроки</h2>
          ${leaderList(leaders)}
        </section>
        <section class="table-card" aria-labelledby="world">
          <div class="section-head"><h2 id="world">Мировая сцена</h2><a href="#/world">Все турниры</a></div>
          ${worldTeaser()}
        </section>
      </div>
    </div>

    <section class="section" aria-labelledby="disciplines">
      <div class="section-head"><h2 id="disciplines">Игры</h2><a href="#/games">Все игры</a></div>
      <div class="game-tiles">${games.map(gameTile).join('')}</div>
    </section>

    <section class="section" aria-labelledby="how">
      <h2 id="how">Как участвовать</h2>
      <ol class="steps">
        <li><span class="step-icon" style="color:#4cc3d9">${stepIcons.account}</span><h3>Создайте аккаунт</h3><p>Нужны только имя, email и пароль.</p></li>
        <li><span class="step-icon" style="color:#3ecf8e">${stepIcons.apply}</span><h3>Подайте заявку</h3><p>Укажите игровой никнейм на странице турнира и дождитесь подтверждения организатора.</p></li>
        <li><span class="step-icon" style="color:#f5b13d">${stepIcons.trophy}</span><h3>Играйте</h3><p>После матчей организатор внесёт результаты, и они появятся в таблице турнира.</p></li>
      </ol>
    </section>`;

  $('#hero-join', main)?.addEventListener('click', () => openAuth('register'));
}
