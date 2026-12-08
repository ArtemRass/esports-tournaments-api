import { config } from './config/env.js';
import { prisma } from './config/prisma.js';
import { createApp } from './app.js';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`REST API запущен: http://localhost:${config.port}/api (режим: ${config.nodeEnv})`);
});

async function shutdown(signal) {
  console.log(`Получен сигнал ${signal}, завершение работы...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
