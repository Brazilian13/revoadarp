import 'express-async-errors';
import { createServer } from 'http';

import { loadEnv } from './config/env.js';
import { createApp } from './app.js';
import { prisma } from './config/prisma.js';

async function bootstrap() {
  const env = loadEnv();
  const app = await createApp();

  const server = createServer(app);

  server.listen(env.PORT, () => {
    console.log(`🚀 API rodando na porta ${env.PORT}`);
  });

  const shutdown = async () => {
    console.log('\n⏹️ Encerrando servidor...');
    await prisma.$disconnect();
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  console.error('Falha ao iniciar a API', error);
  process.exit(1);
});
