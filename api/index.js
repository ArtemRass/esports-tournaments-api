// Точка входа для Vercel: то же Express-приложение, но без app.listen().
// Локально сервер по-прежнему запускается через src/server.js.
import { createApp } from '../src/app.js';

export default createApp();
