// Точка входа: боковое меню, «хлебные крошки» и маршрутизация по hash (#/...)
import { api, session } from './api.js';
import { $, esc, errorHtml } from './dom.js';
import { icons } from './ui/icons.js';
import { initModals, renderAccount, openAuth } from './ui/modal.js';
import { homeView } from './views/home.js';
import { scheduleView } from './views/schedule.js';
import { tournamentView } from './views/tournaments.js';
import { worldView } from './views/world.js';
import { loginView, registerView } from './views/auth.js';
import { gamesView } from './views/games.js';
import { myView } from './views/my.js';
import { adminView, tournamentFormView } from './views/admin.js';

const routes = [
  { path: /^\/$/, view: homeView, title: 'Обзор' },
  { path: /^\/tournaments$/, view: scheduleView, title: 'Турниры' },
  { path: /^\/tournaments\/(\d+)$/, view: tournamentView, title: 'Турнир', parent: ['/tournaments', 'Турниры'] },
  { path: /^\/games$/, view: gamesView, title: 'Игры' },
  { path: /^\/world$/, view: worldView, title: 'Мировая сцена' },
  { path: /^\/login$/, view: loginView, title: 'Обзор' },
  { path: /^\/register$/, view: registerView, title: 'Обзор' },
  { path: /^\/my$/, view: myView, title: 'Мои заявки', auth: true },
  { path: /^\/admin$/, view: adminView, title: 'Управление', admin: true },
  { path: /^\/admin\/tournaments\/new$/, view: tournamentFormView, title: 'Новый турнир', admin: true, parent: ['/admin', 'Управление'] },
  { path: /^\/admin\/tournaments\/(\d+)\/edit$/, view: tournamentFormView, title: 'Изменение турнира', admin: true, parent: ['/admin', 'Управление'] },
];

/* ---------- Боковое меню ---------- */

const counts = {};

/** Числа рядом с пунктами меню подгружаются отдельно и не задерживают страницу */
async function loadCounts() {
  try {
    const [open, mine] = await Promise.all([
      api.get('/tournaments?status=REGISTRATION_OPEN&limit=1'),
      session.user ? api.get('/registrations/my') : null,
    ]);
    counts['/tournaments'] = open.meta.total;
    counts['/my'] = mine?.data.length;
    renderNav(currentPath());
  } catch {
    // Без чисел меню остаётся рабочим
  }
}

function renderNav(path) {
  const section = `/${path.split('/')[1] ?? ''}`;
  const link = (href, icon, text) => {
    const count = counts[href] ? `<span class="count">${counts[href]}</span>` : '';
    return `<a href="#${href}"${section === href ? ' aria-current="page"' : ''}>${icons[icon]}${text}${count}</a>`;
  };
  const items = [
    link('/', 'home', 'Обзор'),
    link('/tournaments', 'calendar', 'Турниры'),
    link('/games', 'gamepad', 'Игры'),
    link('/world', 'globe', 'Мировая сцена'),
  ];
  if (session.user) {
    items.push('<span class="group">Личное</span>', link('/my', 'ticket', 'Мои заявки'));
    if (session.isAdmin) items.push(link('/admin', 'shield', 'Управление'));
  }
  $('#nav').innerHTML = items.join('');

  const open = counts['/tournaments'];
  $('#side-foot').innerHTML = session.user
    ? `<p>${open ? `Открыт набор в турниры: ${open}.` : 'Следите за новыми турнирами.'} Успейте подать заявку.</p>
       <a class="btn btn-primary btn-small" href="#/tournaments?status=REGISTRATION_OPEN">Смотреть турниры</a>`
    : `<p>Создайте аккаунт, чтобы подавать заявки и видеть свои результаты.</p>
       <button class="btn btn-primary btn-small" type="button" id="side-join">Создать аккаунт</button>`;
  $('#side-join')?.addEventListener('click', () => openAuth('register'));
}

function renderCrumbs(route) {
  const parts = ['<a href="#/">Лобби</a>'];
  if (route?.parent) parts.push(`<a href="#${route.parent[0]}">${route.parent[1]}</a>`);
  parts.push(`<span>${esc(route?.title ?? 'Нет страницы')}</span>`);
  $('#crumbs').innerHTML = parts.join('<span aria-hidden="true">/</span>');
}

/** Название турнира в «крошках» подставляет страница турнира */
export function setCrumbTitle(title) {
  $('#crumbs span:last-child').textContent = title;
}

function toggleSidebar(open) {
  $('#sidebar').classList.toggle('open', open);
  $('#menu-toggle').setAttribute('aria-expanded', String(open));
}

/* ---------- Маршрутизация ---------- */

// Адрес вида #/путь?параметры#якорь
const parseHash = () => {
  const [, path, query = '', anchor = ''] = (location.hash.slice(1) || '/').match(/^([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/);
  return { path: path || '/', query, anchor };
};
const currentPath = () => parseHash().path;

let renderId = 0;

export async function render() {
  const id = ++renderId;
  const { path, query, anchor } = parseHash();
  const main = $('#main');
  const route = routes.find((r) => r.path.test(path));
  renderNav(path);
  renderCrumbs(route);
  renderAccount();
  toggleSidebar(false);

  if (!route) {
    main.innerHTML = '<h1>Страница не найдена</h1><p class="muted">Проверьте адрес или вернитесь <a href="#/">на главную</a>.</p>';
    return;
  }
  if ((route.auth || route.admin) && !session.user) {
    main.innerHTML = `<div class="empty"><p>Этот раздел доступен после входа в аккаунт.</p>
      <button class="btn btn-primary" type="button" id="need-auth">Войти</button></div>`;
    $('#need-auth').addEventListener('click', () => openAuth('login'));
    openAuth('login');
    return;
  }
  if (route.admin && !session.isAdmin) {
    main.innerHTML = '<h1>Нет доступа</h1><p class="muted">Этот раздел доступен только администратору.</p>';
    return;
  }

  main.innerHTML = '<p class="loading">Загрузка…</p>';
  // Представление строится в отдельном контейнере и выводится, только если
  // за время загрузки пользователь не перешёл на другую страницу
  const view = document.createElement('div');
  try {
    await route.view(view, path.match(route.path).slice(1), new URLSearchParams(query));
  } catch (err) {
    view.innerHTML = `<h1>Не получилось загрузить страницу</h1>${errorHtml(err)}`;
  }
  if (id !== renderId) return;
  main.replaceChildren(view);
  main.focus({ preventScroll: true });
  const target = anchor && document.getElementById(anchor);
  if (target) target.scrollIntoView({ block: 'start' });
  else window.scrollTo(0, 0);
}

initModals();
$('#menu-toggle').addEventListener('click', () => toggleSidebar(!$('#sidebar').classList.contains('open')));
window.addEventListener('hashchange', render);
window.addEventListener('session-change', () => {
  loadCounts();
  render();
});
render();
loadCounts();
