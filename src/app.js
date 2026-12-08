import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import './validators/common.schemas.js'; // подключает русскую локализацию сообщений Zod
import helmet from 'helmet';
import cors from 'cors';
import apiRoutes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

/** Сборка Express-приложения (без запуска сервера — удобно для тестов) */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  // upgrade-insecure-requests отключён: сайт открывается локально по http://localhost
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', apiRoutes);

  // Веб-интерфейс (сайт): статические файлы из каталога public
  app.use(express.static(publicDir));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
