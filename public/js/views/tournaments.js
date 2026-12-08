import { api, session } from '../api.js';
import {
  $, $$, esc, formatDate, money, statusBadge, statusOptions, toast, errorHtml, emptyState, formData,
  REGISTRATION_STATUS,
} from '../dom.js';
import { runAction } from '../actions.js';
import { setCrumbTitle } from '../app.js';
import { gameArt } from '../ui/art.js';
import { initials, seats } from '../ui/cards.js';
import { confirmDialog, openAuth } from '../ui/modal.js';

/* ---------- Страница турнира ---------- */

function standingsTable(standings) {
  if (!standings.length) return emptyState('Результаты появятся после начала турнира.');
  const rows = standings
    .map(
      (s) => `<tr>
        <td class="place place-${s.place}">${s.place}</td>
        <td><div class="nick">${esc(s.nickname)}</div><div class="player">${esc(s.player.name)}</div></td>
        <td class="num">${s.wins}</td><td class="num">${s.losses}</td><td class="num"><strong>${s.points}</strong></td>
      </tr>`,
    )
    .join('');
  return `<table class="standings">
    <thead><tr><th>Место</th><th>Участник</th><th class="num">Победы</th><th class="num">Поражения</th><th class="num">Очки</th></tr></thead>
    <tbody>${rows}</tbody></table>`;
}

function participantsList(participants) {
  if (!participants.length) return emptyState('Подтверждённых участников пока нет.');
  return `<ul class="people">${participants
    .map((p) => `<li><span class="avatar" aria-hidden="true">${esc(initials(p.user.name))}</span>
      <span class="who"><span class="nick">${esc(p.nickname)}</span><span>${esc(p.user.name)}</span></span></li>`)
    .join('')}</ul>`;
}

function joinBlock(t, myRegistration) {
  if (myRegistration) {
    return `<div class="panel stack"><h3>Ваша заявка</h3>
      <p>Никнейм <strong>${esc(myRegistration.nickname)}</strong>. ${statusBadge(myRegistration.status, REGISTRATION_STATUS)}</p></div>`;
  }
  if (t.status !== 'REGISTRATION_OPEN') return '';
  if (!session.user) {
    return `<div class="panel stack"><h3>Хотите участвовать?</h3>
      <p class="muted">Подать заявку можно после входа в аккаунт.</p>
      <div class="row"><button class="btn btn-primary" type="button" data-auth="login">Войти</button>
      <button class="btn" type="button" data-auth="register">Создать аккаунт</button></div></div>`;
  }
  return `<form class="panel form" id="join-form">
      <h3>Подать заявку</h3>
      <div class="field"><label for="nickname">Игровой никнейм</label>
        <input id="nickname" name="nickname" required minlength="2" maxlength="50" autocomplete="nickname"></div>
      <div id="join-error"></div>
      <div><button class="btn btn-primary" type="submit">Подать заявку</button></div>
    </form>`;
}

function adminBlock(t, registrations) {
  const canScore = ['ONGOING', 'FINISHED'].includes(t.status);
  const rows = registrations
    .map((r) => {
      const res = r.result ?? {};
      const scoring = canScore && r.status === 'APPROVED'
        ? `<form class="row result-form" data-id="${r.id}">
            <small class="muted result-hint">Место, победы, поражения, очки</small>
            <input type="number" name="place" min="1" placeholder="Место" value="${res.place ?? ''}" aria-label="Место" required>
            <input type="number" name="wins" min="0" placeholder="Победы" value="${res.wins ?? ''}" aria-label="Победы">
            <input type="number" name="losses" min="0" placeholder="Пораж." value="${res.losses ?? ''}" aria-label="Поражения">
            <input type="number" name="points" min="0" placeholder="Очки" value="${res.points ?? ''}" aria-label="Очки">
            <button class="btn btn-small" type="submit">Сохранить результат</button>
          </form>`
        : '';
      return `<tr>
        <td><div class="nick">${esc(r.nickname)}</div><div class="player">${esc(r.user.name)}, ${esc(r.user.email)}</div></td>
        <td>${statusBadge(r.status, REGISTRATION_STATUS)}</td>
        <td><div class="row">
          ${r.status !== 'APPROVED' ? `<button class="btn btn-small" data-act="APPROVED" data-id="${r.id}">Подтвердить</button>` : ''}
          ${r.status !== 'REJECTED' && !r.result ? `<button class="btn btn-small" data-act="REJECTED" data-id="${r.id}">Отклонить</button>` : ''}
          <button class="btn btn-small btn-danger" data-act="delete" data-id="${r.id}" data-nick="${esc(r.nickname)}">Удалить</button>
        </div>${scoring}</td>
      </tr>`;
    })
    .join('');

  return `<section class="section" aria-labelledby="manage">
    <div class="row spread">
      <h2 id="manage">Управление турниром</h2>
      <div class="row">
        <label class="sr-only" for="status-select">Статус турнира</label>
        <select id="status-select" aria-label="Статус турнира">
          ${statusOptions(t.status)}
        </select>
        <a class="btn" href="#/admin/tournaments/${t.id}/edit">Изменить</a>
        <button class="btn btn-danger" id="delete-tournament">Удалить турнир</button>
      </div>
    </div>
    ${canScore ? '' : '<p class="muted">Результаты можно вносить, когда турнир идёт или завершён. Смените статус выше.</p>'}
    ${registrations.length
      ? `<div class="table-wrap"><table class="data"><thead><tr><th>Заявка</th><th>Статус</th><th>Действия</th></tr></thead><tbody>${rows}</tbody></table></div>`
      : emptyState('Заявок на этот турнир ещё нет.')}
  </section>`;
}

function bindAdmin(main, t) {
  $('#status-select', main)?.addEventListener('change', (e) =>
    runAction(() => api.patch(`/tournaments/${t.id}`, { status: e.target.value }), 'Статус турнира изменён'),
  );
  $('#delete-tournament', main)?.addEventListener('click', async () => {
    if (!await confirmDialog(`Удалить турнир «${t.title}» вместе со всеми заявками и результатами?`)) return;
    try {
      await api.delete(`/tournaments/${t.id}`);
      toast('Турнир удалён');
      location.hash = '#/tournaments';
    } catch (err) {
      toast(err.message, true);
    }
  });
  $$('button[data-act]', main).forEach((btn) =>
    btn.addEventListener('click', async () => {
      const { act, id } = btn.dataset;
      if (act === 'delete') {
        if (!await confirmDialog(`Удалить заявку участника ${btn.dataset.nick}?`)) return;
        runAction(() => api.delete(`/registrations/${id}`), 'Заявка удалена');
      } else {
        runAction(() => api.patch(`/registrations/${id}/status`, { status: act }),
          act === 'APPROVED' ? 'Заявка подтверждена' : 'Заявка отклонена');
      }
    }),
  );
  $$('.result-form', main).forEach((form) =>
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const body = Object.fromEntries(
        Object.entries(formData(form)).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]),
      );
      runAction(() => api.put(`/registrations/${form.dataset.id}/result`, body), 'Результат сохранён');
    }),
  );
}

export async function tournamentView(main, [id]) {
  const [{ data: t }, { data: participants }, { data: board }, mine, all] = await Promise.all([
    api.get(`/tournaments/${id}`),
    api.get(`/tournaments/${id}/participants`),
    api.get(`/tournaments/${id}/results`),
    session.user ? api.get('/registrations/my') : { data: [] },
    session.isAdmin ? api.get(`/registrations?tournamentId=${id}`) : { data: [] },
  ]);
  const myRegistration = mine.data.find((r) => r.tournamentId === t.id);
  setCrumbTitle(t.title);

  main.innerHTML = `
    <article>
      <header class="cover">
        ${gameArt(t.game, '')}
        <div class="cover-text">
          <div class="row">${statusBadge(t.status)}<a class="status" href="#/tournaments?game=${t.gameId}">${esc(t.game.title)}</a></div>
          <h1>${esc(t.title)}</h1>
          ${t.description ? `<p>${esc(t.description)}</p>` : ''}
        </div>
      </header>
      <dl class="facts">
        <div><dt>Начало</dt><dd>${formatDate(t.startDate)}</dd></div>
        <div><dt>Окончание</dt><dd>${formatDate(t.endDate)}</dd></div>
        <div><dt>Призовой фонд</dt><dd>${money(t.prizePool)}</dd></div>
        <div><dt>Организатор</dt><dd>${esc(t.organizer.name)}</dd></div>
        <div>${seats(t)}</div>
      </dl>
      <div class="layout-2">
        <section class="table-card" aria-labelledby="standings">
          <h2 id="standings">Турнирная таблица</h2>
          <div class="table-wrap">${standingsTable(board.standings)}</div>
        </section>
        <aside class="stack">
          ${joinBlock(t, myRegistration)}
          <section class="table-card" aria-labelledby="people">
            <h2 id="people">Участники</h2>
            ${participantsList(participants)}
          </section>
        </aside>
      </div>
      ${session.isAdmin ? adminBlock(t, all.data) : ''}
    </article>`;

  $$('[data-auth]', main).forEach((btn) => btn.addEventListener('click', () => openAuth(btn.dataset.auth)));
  $('#join-form', main)?.addEventListener('submit', (e) => {
    e.preventDefault();
    runAction(
      () => api.post(`/tournaments/${t.id}/registrations`, formData(e.target)),
      'Заявка подана. Дождитесь подтверждения организатора.',
      (err) => { $('#join-error', main).innerHTML = errorHtml(err); },
    );
  });
  if (session.isAdmin) bindAdmin(main, t);
}
