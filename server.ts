import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import { uploadsRoutes } from './routes/uploads';
import { env } from './config/env';

export async function buildServer() {
  const app = Fastify({
    logger: true
      ? { level: 'debug', transport: { target: 'pino-pretty' } }
      : { level: 'info' }
  });

  await app.register(cors, { origin: true, credentials: true });
  await app.register(multipart, { limits: { fileSize: env.maxFileSize, files: env.maxFiles } });

  await app.register(uploadsRoutes);
  app.get('/health', async () => ({ ok: true }));

  return app;
}
