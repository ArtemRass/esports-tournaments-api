import { api, session } from '../api.js';
import { $, $$, esc, errorHtml, emptyState, formData } from '../dom.js';
import { runAction } from '../actions.js';
import { gameArt } from '../ui/art.js';
import { gameTile } from '../ui/cards.js';
import { confirmDialog } from '../ui/modal.js';

const adminForm = `
  <form class="panel form form-wide" id="game-form">
    <h3 class="full">Новая игра</h3>
    <div class="field"><label for="title">Название</label><input id="title" name="title" required></div>
    <div class="field"><label for="genre">Жанр</label><input id="genre" name="genre" required></div>
    <div id="game-error" class="full"></div>
    <div class="full"><button class="btn btn-primary" type="submit">Добавить игру</button></div>
  </form>`;

function gameRow(g, isAdmin) {
  const count = g._count.tournaments;
  return `<tr>
    <td><a class="row" href="#/tournaments?game=${g.id}"><span class="board-thumb">${gameArt(g, '')}</span><strong>${esc(g.title)}</strong></a></td>
    <td data-genre="${g.id}">${esc(g.genre)}</td>
    <td class="num">${count ? `<a href="#/tournaments?game=${g.id}">${count}</a>` : 0}</td>
    ${isAdmin ? `<td><div class="row">
      <button class="btn btn-small" data-edit="${g.id}">Изменить жанр</button>
      <button class="btn btn-small btn-danger" data-delete="${g.id}">Удалить</button></div></td>` : ''}
  </tr>`;
}

export async function gamesView(main) {
  const { data: games } = await api.get('/games');
  const isAdmin = session.isAdmin;

  main.innerHTML = `
    <div class="page-head">
      <h1>Игры</h1>
      <p>Дисциплины, по которым проводятся турниры. Выберите игру, чтобы увидеть её турниры.</p>
    </div>
    ${games.length
      ? `<div class="game-tiles">${games.map(gameTile).join('')}</div>
        <section class="section" aria-labelledby="list">
          <h2 id="list">Список игр</h2>
          <div class="table-wrap"><table class="data">
            <thead><tr><th>Игра</th><th>Жанр</th><th class="num">Турниров</th>${isAdmin ? '<th>Действия</th>' : ''}</tr></thead>
            <tbody>${games.map((g) => gameRow(g, isAdmin)).join('')}</tbody></table></div>
        </section>`
      : emptyState('Игр пока нет.')}
    ${isAdmin ? `<div class="section">${adminForm}</div>` : ''}`;

  if (!isAdmin) return;

  $('#game-form', main).addEventListener('submit', (e) => {
    e.preventDefault();
    runAction(() => api.post('/games', formData(e.target)), 'Игра добавлена', (err) => {
      $('#game-error', main).innerHTML = errorHtml(err);
    });
  });
  // Жанр редактируется прямо в строке таблицы
  $$('[data-edit]', main).forEach((btn) =>
    btn.addEventListener('click', () => {
      const game = games.find((g) => g.id === Number(btn.dataset.edit));
      const cell = $(`[data-genre="${game.id}"]`, main);
      cell.innerHTML = `<form class="inline-edit">
        <input name="genre" value="${esc(game.genre)}" aria-label="Жанр для ${esc(game.title)}" required maxlength="50">
        <button class="btn btn-small btn-primary" type="submit">Сохранить</button></form>`;
      const form = $('form', cell);
      form.genre.select();
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        runAction(() => api.patch(`/games/${game.id}`, formData(form)), 'Жанр изменён');
      });
    }),
  );
  $$('[data-delete]', main).forEach((btn) =>
    btn.addEventListener('click', async () => {
      const game = games.find((g) => g.id === Number(btn.dataset.delete));
      if (!await confirmDialog(`Удалить игру «${game.title}»?`)) return;
      runAction(() => api.delete(`/games/${game.id}`), 'Игра удалена');
    }),
  );
}
