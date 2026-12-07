import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { getFoodProvider } from './providers/providerFactory.js';
import { initSocketServer } from './sockets/socketServer.js';

async function bootstrap() {
  await prisma.$connect();
  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  const provider = getFoodProvider();

  httpServer.listen(env.PORT, () => {
    console.log(`SplitBite server running on http://localhost:${env.PORT}`);
    console.log(`Provider mode: ${provider.getMeta().sourceLabel}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start SplitBite server:', err);
  process.exit(1);
});
