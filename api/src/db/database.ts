import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

export function localDate(iso: string, timezone: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export class Database {
  private readonly connection: DatabaseSync;

  constructor(path: string) {
    this.connection = new DatabaseSync(path);
    this.connection.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000');
    this.connection.function('new_id', () => randomUUID());
    this.connection.function('local_date', (iso, zone) => localDate(String(iso), String(zone)));
    this.connection.function('normalized', (value) => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
  }

  migrate() {
    this.connection.exec(readFileSync(new URL('../../migrations/001_wallet.sqlite.sql', import.meta.url), 'utf8'));
    this.connection.exec(readFileSync(new URL('../../migrations/002_users.sqlite.sql', import.meta.url), 'utf8'));
  }

  query(sql: string, values: (SQLInputValue | undefined)[] = []) {
    const params: Record<string, SQLInputValue> = {};
    for (const match of sql.matchAll(/\$(\d+)/g)) params[match[0]] = values[Number(match[1]) - 1] ?? null;
    const rows = this.connection.prepare(sql).all(params);
    return { rows, rowCount: rows.length };
  }

  transaction<T>(operation: () => T) {
    this.connection.exec('BEGIN IMMEDIATE');
    try {
      const result = operation();
      this.connection.exec('COMMIT');
      return result;
    } catch (error) {
      this.connection.exec('ROLLBACK');
      throw error;
    }
  }

  close() {
    this.connection.close();
  }
}
