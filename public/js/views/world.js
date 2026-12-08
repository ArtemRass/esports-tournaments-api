// Мировая сцена: крупные международные турниры 2026 года со ссылками на источники
import { esc } from '../dom.js';
import { gameArt } from '../ui/art.js';
import { WORLD_EVENTS, WORLD_UPDATED } from '../data/world.js';

function worldCard(e) {
  const facts = [['Когда', e.when], e.where && ['Где', e.where], e.prize && ['Призовые', e.prize], ...e.result]
    .filter(Boolean)
    .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`)
    .join('');
  return `<article class="world-card" id="${e.id}">
    <div class="card-art">${gameArt(e, e.game)}${e.live ? '<span class="status status-ONGOING">Идёт сейчас</span>' : '<span class="status status-FINISHED">Завершён</span>'}</div>
    <div class="card-body">
      <h3>${esc(e.title)}</h3>
      <p class="muted">${esc(e.summary)}</p>
      <dl class="world-result">${facts}</dl>
      <a class="world-link" href="${e.source}" target="_blank" rel="noopener noreferrer">Источник: ${esc(e.sourceName)}</a>
    </div>
  </article>`;
}

export async function worldView(main) {
  main.innerHTML = `
    <div class="page-head">
      <h1>Мировая сцена</h1>
      <p>Крупнейшие международные турниры сезона 2026 года: где проходят, кто победил и сколько разыгрывают.</p>
    </div>
    <p class="note">Раздел обновляется вручную, данные на ${WORLD_UPDATED}. Подробности и актуальные результаты смотрите по ссылке на источник.</p>
    <div class="world-grid section">${WORLD_EVENTS.map(worldCard).join('')}</div>`;
}
