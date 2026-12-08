import { api } from '../api.js';
import { $$, esc, formatDate, statusBadge, emptyState, REGISTRATION_STATUS } from '../dom.js';
import { runAction } from '../actions.js';
import { confirmDialog } from '../ui/modal.js';

export async function myView(main) {
  const { data } = await api.get('/registrations/my');

  const rows = data
    .map((r) => {
      const canCancel = r.tournament.status === 'REGISTRATION_OPEN';
      const result = r.result ? `${r.result.place} место, ${r.result.points} очк.` : '—';
      return `<tr>
        <td><a href="#/tournaments/${r.tournament.id}"><strong>${esc(r.tournament.title)}</strong></a>
          <div class="player">${esc(r.tournament.game.title)}, ${formatDate(r.tournament.startDate, false)}</div></td>
        <td>${esc(r.nickname)}</td>
        <td>${statusBadge(r.status, REGISTRATION_STATUS)}</td>
        <td>${result}</td>
        <td>${canCancel ? `<button class="btn btn-small btn-danger" data-cancel="${r.id}">Отменить заявку</button>` : ''}</td>
      </tr>`;
    })
    .join('');

  main.innerHTML = `
    <div class="page-head">
      <h1>Мои заявки</h1>
      <p>Статусы ваших заявок и результаты выступлений.</p>
    </div>
    ${data.length
      ? `<div class="table-wrap"><table class="data">
          <thead><tr><th>Турнир</th><th>Никнейм</th><th>Статус</th><th>Результат</th><th></th></tr></thead>
          <tbody>${rows}</tbody></table></div>`
      : emptyState('Вы ещё не подавали заявок.', '<a class="btn btn-primary" href="#/tournaments">Выбрать турнир</a>')}`;

  $$('[data-cancel]', main).forEach((btn) =>
    btn.addEventListener('click', async () => {
      if (!await confirmDialog('Отменить заявку? Подать её снова можно, пока идёт набор.', 'Да, отменить')) return;
      runAction(() => api.delete(`/registrations/${btn.dataset.cancel}`), 'Заявка отменена');
    }),
  );
}
