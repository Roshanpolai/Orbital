import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { redis } from './config/redis';
import { startDeadlineScheduler, stopDeadlineScheduler } from './services/scheduler.service';
import { initSocketServer } from './services/socket.service';

async function startServer() {
  const app = createApp();
  const httpServer = http.createServer(app);

  // Connect to Redis if available (non-blocking warning if Redis isn't started yet)
  try {
    await redis.connect();
    console.log('Connected to Redis');
  } catch (err) {
    console.warn(
      'Redis not connected at startup (rate-limit/cache features will wait for Redis):',
      err instanceof Error ? err.message : err
    );
  }

  await initSocketServer(httpServer);
  startDeadlineScheduler();

  httpServer.listen(env.PORT, () => {
    console.log(`TeamFlow AI server running on http://localhost:${env.PORT}`);
    console.log(`API docs available at http://localhost:${env.PORT}/api/docs`);
  });

  const shutdown = async () => {
    console.log('Shutting down gracefully...');
    stopDeadlineScheduler();
    httpServer.close(async () => {
      await prisma.$disconnect();
      redis.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
