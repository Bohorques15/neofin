import { Database } from './database.js';

const db = new Database(process.env.SQLITE_PATH ?? 'neofin.sqlite');
try {
  db.migrate();
} finally {
  db.close();
}
