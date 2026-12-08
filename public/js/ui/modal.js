// Окно входа и регистрации, меню аккаунта и окно подтверждения
import { api, session } from '../api.js';
import { $, $$, esc, errorHtml, formData, toast } from '../dom.js';
import { initials } from './cards.js';

/* ---------- Вход и регистрация ---------- */

function showTab(name) {
  for (const tab of ['login', 'register']) {
    const active = tab === name;
    $(`#tab-${tab}`).setAttribute('aria-selected', String(active));
    $(`#${tab}-form`).hidden = !active;
  }
  $(`#${name}-form input`).focus();
}

/** Открывает окно аккаунта на вкладке «Вход» или «Регистрация» */
export function openAuth(tab = 'login') {
  const dialog = $('#auth-dialog');
  $$('.form-slot', dialog).forEach((slot) => { slot.innerHTML = ''; });
  if (!dialog.open) dialog.showModal();
  showTab(tab);
}

function bindAuthForm(form, endpoint, message) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      session.save(await api.post(endpoint, formData(form)));
      form.reset();
      $('#auth-dialog').close();
      toast(message);
      window.dispatchEvent(new Event('session-change'));
    } catch (err) {
      form.querySelector('.form-slot').innerHTML = errorHtml(err);
    } finally {
      button.disabled = false;
    }
  });
}

/* ---------- Меню аккаунта ---------- */

function closeMenu() {
  $('#account-menu')?.setAttribute('hidden', '');
  $('#account-btn')?.setAttribute('aria-expanded', 'false');
}

/** Кнопка в шапке: «Войти» для гостя или «Аккаунт» с выпадающим меню */
export function renderAccount() {
  const box = $('#account');
  const user = session.user;
  if (!user) {
    box.innerHTML = '<button class="btn btn-primary" type="button" id="open-auth">Войти</button>';
    $('#open-auth').addEventListener('click', () => openAuth('login'));
    return;
  }
  box.innerHTML = `
    <button class="account-btn" type="button" id="account-btn" aria-haspopup="true" aria-expanded="false" aria-controls="account-menu">
      <span class="avatar" aria-hidden="true">${esc(initials(user.name))}</span><span class="label">Аккаунт</span>
    </button>
    <div class="account-menu" id="account-menu" hidden>
      <div class="account-who"><strong>${esc(user.name)}</strong><span>${esc(user.email)}</span>
        <span class="role">${session.isAdmin ? 'Администратор' : 'Игрок'}</span></div>
      <a href="#/my">Мои заявки</a>
      ${session.isAdmin ? '<a href="#/admin">Управление</a><a href="#/admin/tournaments/new">Создать турнир</a>' : ''}
      <button type="button" id="logout">Выйти</button>
    </div>`;

  $('#account-btn').addEventListener('click', (event) => {
    event.stopPropagation();
    const menu = $('#account-menu');
    const willOpen = menu.hasAttribute('hidden');
    menu.toggleAttribute('hidden', !willOpen);
    event.currentTarget.setAttribute('aria-expanded', String(willOpen));
  });
  $('#account-menu').addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });
  $('#logout').addEventListener('click', () => {
    session.clear();
    closeMenu();
    toast('Вы вышли из аккаунта');
    window.dispatchEvent(new Event('session-change'));
  });
}

/* ---------- Подтверждение ---------- */

/** Окно «Вы уверены?» вместо системного confirm(); возвращает Promise<boolean> */
export function confirmDialog(text, actionLabel = 'Удалить') {
  const dialog = $('#confirm-dialog');
  $('#confirm-text').textContent = text;
  $('#confirm-yes').textContent = actionLabel;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
  });
}

/* ---------- Инициализация ---------- */

export function initModals() {
  $('#tab-login').addEventListener('click', () => showTab('login'));
  $('#tab-register').addEventListener('click', () => showTab('register'));
  bindAuthForm($('#login-form'), '/auth/login', 'Вы вошли в аккаунт');
  bindAuthForm($('#register-form'), '/auth/register', 'Аккаунт создан');
  $('#confirm-yes').addEventListener('click', () => $('#confirm-dialog').close('yes'));

  for (const dialog of $$('dialog')) {
    $$('[data-close]', dialog).forEach((btn) => btn.addEventListener('click', () => dialog.close()));
    // Клик по затемнённому фону закрывает окно
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  }
  document.addEventListener('click', (event) => {
    if (!event.target.closest('#account')) closeMenu();
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });
}
