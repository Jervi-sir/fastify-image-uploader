import { buildServer } from './server';
import { pool } from './db/pool';
import { env } from './config/env';

async function main() {
  const app = await buildServer();
  await app.listen({ port: env.port, host: env.host });
  app.log.info(`Fastify listening on http://${env.host}:${env.port}`);

  const shutdown = async () => {
    try { await app.close(); } catch {}
    try { await pool.end(); } catch {}
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
