import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../db/database.js';
import { cents, id, name, object } from '../../db/schema.js';

const account = object({ id, name, openingCents: cents, balanceCents: { type: 'integer' } });

export const registerAccounts: FastifyPluginAsync<{ db: Database }> = async (app, { db }) => {
  app.get('/accounts', { schema: { response: { 200: { type: 'array', items: account } } } }, async ({ owner }) => {
    const result = await db.query(
      `SELECT a.id, a.name, a.opening_cents AS "openingCents",
        a.opening_cents + COALESCE(sum(m.amount_cents), 0) AS "balanceCents"
      FROM accounts a LEFT JOIN movements m
        ON m.owner = a.owner AND m.account_id = a.id
      WHERE a.owner = $1 GROUP BY a.owner, a.id ORDER BY a.name, a.id`, [owner],
    );
    return result.rows;
  });

  app.post<{ Body: { name: string; openingCents: number } }>('/accounts', {
    schema: { body: object({ name, openingCents: cents }), response: { 201: account } },
  }, async ({ owner, body }, reply) => {
    const result = await db.query(
      `INSERT INTO accounts (owner, name, opening_cents) VALUES ($1, $2, $3)
       RETURNING id, name, opening_cents AS "openingCents", opening_cents AS "balanceCents"`,
      [owner, body.name.trim(), body.openingCents],
    );
    return reply.code(201).send(result.rows[0]);
  });
  app.put<{ Params: { id: string }; Body: { name: string; openingCents: number } }>('/accounts/:id', {
    schema: { params: object({ id }), body: object({ name, openingCents: cents }), response: { 200: object({ id }) } },
  }, async ({ owner, params, body }, reply) => {
    const result = await db.query(
      'UPDATE accounts SET name = $3, opening_cents = $4 WHERE owner = $1 AND id = $2 RETURNING id',
      [owner, params.id, body.name.trim(), body.openingCents],
    );
    return result.rows[0] ?? reply.code(404).send({ message: 'Cuenta no encontrada.' });
  });

  app.delete<{ Params: { id: string } }>('/accounts/:id', {
    schema: { params: object({ id }), response: { 200: object({ id }) } },
  }, async ({ owner, params }, reply) => {
    const args = [owner, params.id];
    const result = await db.query(
      `DELETE FROM accounts WHERE owner = $1 AND id = $2 AND NOT EXISTS (
        SELECT 1 FROM movements WHERE owner = $1 AND account_id = $2
      ) RETURNING id`, args,
    );
    if (result.rows[0]) return result.rows[0];
    const account = await db.query('SELECT id FROM accounts WHERE owner = $1 AND id = $2', args);
    return account.rows[0]
      ? reply.code(409).send({ message: 'Para eliminar esta cuenta, mueve sus transacciones a otra cuenta o elimínalas primero.' })
      : reply.code(404).send({ message: 'Cuenta no encontrada.' });
  });
};
