import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../db/database.js';
import { object } from '../../db/schema.js';

const defaults = [
  ['Vivienda', 'vivienda', 'home', '#2563EB'],
  ['Alimentación y Súper', 'alimentacion y super', 'cart', '#10B981'],
  ['Transporte', 'transporte', 'car', '#F59E0B'],
  ['Entretenimiento', 'entretenimiento', 'musical-notes', '#B541FA'],
  ['Salud y Bienestar', 'salud y bienestar', 'medkit', '#EC4899'],
  ['Servicios y Tecnología', 'servicios y tecnologia', 'flash', '#6366F1'],
  ['Otros y ocio', 'otros y ocio', 'grid', '#94A3B8'],
];

const timezone = { type: 'string', minLength: 1, maxLength: 100 };

export const registerBootstrap: FastifyPluginAsync<{ db: Database }> = async (app, { db }) => {
  app.post<{ Body: { timezone: string } }>('/wallet', {
    schema: { body: object({ timezone }), response: { 200: object({ timezone }) } },
  }, async ({ owner, body }, reply) => {
    try {
      new Intl.DateTimeFormat('es', { timeZone: body.timezone });
    } catch {
      return reply.code(400).send({ message: 'Zona horaria inválida.' });
    }

    return db.transaction(() => {
      const created = db.query(
        'INSERT INTO wallets (owner, timezone) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING timezone',
        [owner, body.timezone],
      );
      if (created.rowCount) {
        for (const category of defaults) {
          db.query(
            'INSERT INTO categories (owner, name, normalized_name, icon, color) VALUES ($1, $2, $3, $4, $5)',
            [owner, ...category],
          );
        }
      }
      const result = db.query('SELECT timezone FROM wallets WHERE owner = $1', [owner]);
      return result.rows[0];
    });
  });
};
