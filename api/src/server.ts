import { Database } from './db/database.js';
import { buildApp } from './app.js';
import { jwtOptions } from './auth/token.js';

const { SQLITE_PATH = 'neofin.sqlite', JWT_SECRET, PORT = '3000', HOST = '127.0.0.1' } = process.env;
if (!JWT_SECRET) throw new Error('Configura JWT_SECRET.');

const db = new Database(SQLITE_PATH);
db.migrate();
const app = buildApp(db, jwtOptions(JWT_SECRET));
app.addHook('onClose', async () => db.close());
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void app.close().catch((error: unknown) => {
      app.log.error(error);
      process.exitCode = 1;
    });
  });
}
try {
  await app.listen({ port: Number(PORT), host: HOST });
} catch (error) {
  app.log.error(error);
  await app.close();
  process.exitCode = 1;
}
