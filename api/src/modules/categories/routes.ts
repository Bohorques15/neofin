import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../db/database.js';
import { id, name, object } from '../../db/schema.js';

export const normalizeName = (value: string) =>
  value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');

const details = {
  name, description: { type: 'string', maxLength: 1000 },
  icon: { type: 'string', pattern: '^[a-z0-9-]{1,80}$' },
};
const category = object({ id, ...details, color: { type: 'string' } });
const fields = 'id, name, description, icon, color';

export const registerCategories: FastifyPluginAsync<{ db: Database }> = async (app, { db }) => {
  app.get('/categories', {
    schema: { response: { 200: { type: 'array', items: category } } },
  }, async ({ owner }) => (await db.query(
    `SELECT ${fields} FROM categories WHERE owner = $1 ORDER BY name, id`, [owner],
  )).rows);

  app.post<{ Body: { name: string; description?: string; icon: string } }>('/categories', {
    schema: { body: object(details, ['name', 'icon']), response: { 201: category } },
  }, async ({ owner, body }, reply) => {
    const normalized = normalizeName(body.name);
    if (!normalized) return reply.code(400).send({ message: 'Escribe un nombre para la categoría.' });
    const { rows } = await db.query(
      `INSERT INTO categories (owner, name, normalized_name, description, icon, color)
       VALUES ($1, $2, $3, $4, $5, '#2563EB')
       ON CONFLICT (owner, normalized_name) DO NOTHING RETURNING ${fields}`,
      [owner, body.name.trim(), normalized, body.description?.trim() ?? '', body.icon],
    );
    return rows[0]
      ? reply.code(201).send(rows[0])
      : reply.code(409).send({ message: 'Ya existe una categoría con ese nombre.' });
  });

  app.patch<{ Params: { id: string }; Body: { name: string; description: string; icon: string } }>(
    '/categories/:id', {
      schema: { params: object({ id }), body: object(details), response: { 200: category } },
    },
    async ({ owner, params, body }, reply) => {
      const normalized = normalizeName(body.name);
      if (!normalized) return reply.code(400).send({ message: 'Escribe un nombre para la categoría.' });
      const { rows } = await db.query(
        `UPDATE categories SET name = $3, normalized_name = $4, description = $5, icon = $6
        WHERE owner = $1 AND id = $2 RETURNING ${fields}`,
        [owner, params.id, body.name.trim(), normalized, body.description.trim(), body.icon],
      );
      return rows[0] ?? reply.code(404).send({ message: 'Categoría no disponible.' });
    },
  );
};
