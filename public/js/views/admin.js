import { api, session } from '../api.js';
import { $, $$, esc, formatDate, toast, errorHtml, emptyState, formData, statusOptions } from '../dom.js';
import { runAction } from '../actions.js';
import { stat } from '../ui/cards.js';
import { icons } from '../ui/icons.js';

export async function adminView(main) {
  const [{ data: pending }, { data: users }] = await Promise.all([
    api.get('/registrations?status=PENDING'),
    api.get('/users'),
  ]);

  const pendingRows = pending
    .map(
      (r) => `<tr>
        <td><a href="#/tournaments/${r.tournament.id}">${esc(r.tournament.title)}</a></td>
        <td><div class="nick">${esc(r.nickname)}</div><div class="player">${esc(r.user.name)}, ${esc(r.user.email)}</div></td>
        <td>${formatDate(r.createdAt)}</td>
        <td><div class="row">
          <button class="btn btn-small" data-status="APPROVED" data-id="${r.id}">Подтвердить</button>
          <button class="btn btn-small btn-danger" data-status="REJECTED" data-id="${r.id}">Отклонить</button>
        </div></td>
      </tr>`,
    )
    .join('');

  const userRows = users
    .map((u) => {
      const self = u.id === session.user.id;
      const next = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
      return `<tr>
        <td><strong>${esc(u.name)}</strong><div class="player">${esc(u.email)}</div></td>
        <td>${u.role === 'ADMIN' ? 'Администратор' : 'Игрок'}</td>
        <td>${u._count.registrations}</td>
        <td>${self ? '<span class="muted">Это вы</span>' : `<button class="btn btn-small" data-role="${next}" data-id="${u.id}">${next === 'ADMIN' ? 'Сделать администратором' : 'Сделать игроком'}</button>`}</td>
      </tr>`;
    })
    .join('');

  main.innerHTML = `
    <div class="page-head">
      <div class="row spread">
        <h1>Управление</h1>
        <a class="btn btn-primary" href="#/admin/tournaments/new">Создать турнир</a>
      </div>
      <p>Заявки, ожидающие решения, и роли пользователей.</p>
    </div>
    <div class="stats">
      ${stat('#/admin#queue', icons.ticket, '#f5b13d', pending.length, 'Заявок ждут решения')}
      ${stat('#/admin#users', icons.users, '#4cc3d9', users.length, 'Пользователей')}
      ${stat('#/admin#users', icons.shield, '#3ecf8e', users.filter((u) => u.role === 'ADMIN').length, 'Администраторов')}
      ${stat('#/tournaments', icons.calendar, '#f06b6b', 'Расписание', 'Перейти к турнирам')}
    </div>
    <section class="section" aria-labelledby="queue">
      <h2 id="queue">Заявки на рассмотрении</h2>
      ${pending.length
        ? `<div class="table-wrap"><table class="data"><thead><tr><th>Турнир</th><th>Участник</th><th>Подана</th><th>Решение</th></tr></thead><tbody>${pendingRows}</tbody></table></div>`
        : emptyState('Новых заявок нет.')}
    </section>
    <section class="section" aria-labelledby="users">
      <h2 id="users">Пользователи</h2>
      <div class="table-wrap"><table class="data"><thead><tr><th>Пользователь</th><th>Роль</th><th>Заявок</th><th></th></tr></thead><tbody>${userRows}</tbody></table></div>
    </section>`;

  $$('[data-status]', main).forEach((btn) =>
    btn.addEventListener('click', () => {
      const { id, status } = btn.dataset;
      runAction(() => api.patch(`/registrations/${id}/status`, { status }),
        status === 'APPROVED' ? 'Заявка подтверждена' : 'Заявка отклонена');
    }),
  );
  $$('[data-role]', main).forEach((btn) =>
    btn.addEventListener('click', () =>
      runAction(() => api.patch(`/users/${btn.dataset.id}/role`, { role: btn.dataset.role }), 'Роль изменена'),
    ),
  );
}

/** Значение для input type="datetime-local" в местном времени */
function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export async function tournamentFormView(main, [id]) {
  const [{ data: games }, current] = await Promise.all([
    api.get('/games'),
    id ? api.get(`/tournaments/${id}`).then((r) => r.data) : null,
  ]);
  const t = current ?? { status: 'DRAFT', maxParticipants: 16, prizePool: 0 };

  main.innerHTML = `
    <div class="page-head">
      <h1>${id ? 'Изменение турнира' : 'Новый турнир'}</h1>
    </div>
    <form class="form form-wide" id="tournament-form" novalidate>
      <div class="field full"><label for="title">Название</label>
        <input id="title" name="title" required minlength="3" maxlength="150" value="${esc(t.title)}"></div>
      <div class="field full"><label for="description">Описание и правила</label>
        <textarea id="description" name="description" maxlength="2000">${esc(t.description)}</textarea></div>
      <div class="field"><label for="gameId">Игра</label>
        <select id="gameId" name="gameId" required>
          ${games.map((g) => `<option value="${g.id}"${g.id === t.gameId ? ' selected' : ''}>${esc(g.title)}</option>`).join('')}
        </select></div>
      <div class="field"><label for="status">Статус</label>
        <select id="status" name="status">
          ${statusOptions(t.status)}
        </select></div>
      <div class="field"><label for="startDate">Начало</label>
        <input id="startDate" name="startDate" type="datetime-local" required value="${toLocalInput(t.startDate)}"></div>
      <div class="field"><label for="endDate">Окончание</label>
        <input id="endDate" name="endDate" type="datetime-local" value="${toLocalInput(t.endDate)}">
        <small>Можно оставить пустым.</small></div>
      <div class="field"><label for="maxParticipants">Мест</label>
        <input id="maxParticipants" name="maxParticipants" type="number" min="2" max="1024" required value="${t.maxParticipants}"></div>
      <div class="field"><label for="prizePool">Призовой фонд, ₸</label>
        <input id="prizePool" name="prizePool" type="number" min="0" value="${t.prizePool}"></div>
      <div id="form-error" class="full"></div>
      <div class="row full">
        <button class="btn btn-primary" type="submit">${id ? 'Сохранить изменения' : 'Создать турнир'}</button>
        <a class="btn" href="${id ? `#/tournaments/${id}` : '#/admin'}">Отмена</a>
      </div>
    </form>`;

  $('#tournament-form', main).addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = formData(e.target);
    const body = {
      title: v.title,
      description: v.description || null,
      gameId: Number(v.gameId),
      status: v.status,
      startDate: v.startDate ? new Date(v.startDate).toISOString() : '',
      endDate: v.endDate ? new Date(v.endDate).toISOString() : null,
      maxParticipants: Number(v.maxParticipants),
      prizePool: Number(v.prizePool || 0),
    };
    try {
      const { data } = id ? await api.patch(`/tournaments/${id}`, body) : await api.post('/tournaments', body);
      toast(id ? 'Изменения сохранены' : 'Турнир создан');
      location.hash = `#/tournaments/${data.id}`;
    } catch (err) {
      $('#form-error', main).innerHTML = errorHtml(err);
    }
  });
}
