// Адреса #/login и #/register открывают окно аккаунта поверх главной страницы
import { session } from '../api.js';
import { openAuth } from '../ui/modal.js';
import { homeView } from './home.js';

function authRoute(tab) {
  return async (main) => {
    await homeView(main);
    if (!session.user) openAuth(tab);
  };
}

export const loginView = authRoute('login');
export const registerView = authRoute('register');
