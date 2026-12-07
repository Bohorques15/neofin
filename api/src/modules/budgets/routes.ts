import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../db/database.js';
import { cents, id, name, object } from '../../db/schema.js';
import { normalizeName } from '../categories/routes.js';

const positive = { ...cents, minimum: 1 };
const integer = { type: 'integer' };
const interval = { enum: ['mensual', 'primera', 'segunda'] };
const month = { type: 'string', pattern: '^[1-9][0-9]{3}-(0[1-9]|1[0-2])$' };
const allocation = object({ categoryId: id, limitCents: positive, spentCents: integer });
const budget = object({
  id, month, interval, limitCents: positive, spentCents: integer, availableCents: integer,
  allocations: { type: 'array', items: allocation },
});
const params = object({ id });

export const budgetRows = `
  WITH periods AS (
    SELECT b.*, w.timezone,
      date(b.month, CASE WHEN b.period = 'segunda' THEN '+15 days' ELSE '+0 days' END) AS starts,
      date(b.month, CASE WHEN b.period = 'primera' THEN '+15 days' ELSE '+1 month' END) AS ends
    FROM budgets b JOIN wallets w USING (owner)
    WHERE b.owner = $1
  )
  SELECT p.id, substr(p.month, 1, 7) AS month, p.period AS interval,
    p.limit_cents AS "limitCents", COALESCE((SELECT sum(-m.amount_cents)
      FROM movements m WHERE m.owner = p.owner AND m.kind = 'gasto'
      AND local_date(m.occurred_at, p.timezone) >= p.starts AND local_date(m.occurred_at, p.timezone) < p.ends
    ), 0) AS "spentCents",
    COALESCE((
      SELECT json_group_array(json_object('categoryId', a.category_id, 'limitCents', a.limit_cents,
        'spentCents', COALESCE((SELECT sum(-m.amount_cents) FROM movements m
          WHERE m.owner = p.owner AND m.category_id = a.category_id AND m.kind = 'gasto'
            AND local_date(m.occurred_at, p.timezone) >= p.starts AND local_date(m.occurred_at, p.timezone) < p.ends), 0)) ORDER BY a.category_id)
      FROM allocations a WHERE a.owner = p.owner AND a.budget_id = p.id
    ), '[]') AS allocations
  FROM periods p`;

const formatBudget = (row: Record<string, unknown>) => ({
  ...row,
  availableCents: Number(row.limitCents) - Number(row.spentCents),
  allocations: JSON.parse(String(row.allocations)),
});

export const registerBudgets: FastifyPluginAsync<{ db: Database }> = async (app, { db }) => {
  app.get('/budgets', {
    schema: { response: { 200: { type: 'array', items: budget } } },
  }, async ({ owner }) => (await db.query(
    budgetRows + ' ORDER BY p.month DESC, p.period', [owner],
  )).rows.map(formatBudget));

  app.get<{ Params: { id: string } }>('/budgets/:id', {
    schema: { params, response: { 200: budget } },
  }, async ({ owner, params }, reply) => {
    const { rows } = await db.query(budgetRows + ' WHERE p.id = $2', [owner, params.id]);
    return rows[0] ? formatBudget(rows[0]) : reply.code(404).send({ message: 'Presupuesto no disponible.' });
  });

  app.post<{ Body: { month: string; interval: string; limitCents: number } }>('/budgets', {
    schema: { body: object({ month, interval, limitCents: positive }), response: { 201: object({ id }) } },
  }, async ({ owner, body }, reply) => {
    const { rows } = await db.query(
      'INSERT INTO budgets (owner, month, period, limit_cents) VALUES ($1,$2,$3,$4) RETURNING id',
      [owner, body.month + '-01', body.interval, body.limitCents],
    );
    return reply.code(201).send(rows[0]);
  });

  app.post<{ Params: { id: string }; Body: { categoryId?: string; name?: string; icon?: string; limitCents: number } }>(
    '/budgets/:id/allocations', {
      schema: {
        params,
        body: {
          ...object({ categoryId: id, name, icon: { type: 'string', pattern: '^[a-z0-9-]{1,80}$' }, limitCents: positive }, ['limitCents']),
          oneOf: [{ required: ['categoryId'] }, { required: ['name'] }],
        },
        response: { 201: object({ categoryId: id }) },
      },
    },
    async ({ owner, params, body }, reply) => {
      const normalized = body.name && normalizeName(body.name);
      if (!body.categoryId && !normalized) return reply.code(400).send({ message: 'Escribe un nombre para la categoría.' });
      const categoryId = db.transaction(() => {
        const category = body.categoryId ?? db.query(
          `INSERT INTO categories (owner, name, normalized_name, icon, color)
           VALUES ($1,$2,$3,$4,'#6366F1')
           ON CONFLICT (owner, normalized_name) DO UPDATE SET normalized_name = excluded.normalized_name
           RETURNING id`,
          [owner, body.name?.trim(), normalized, body.icon ?? 'pricetag'],
        ).rows[0].id;
        db.query('INSERT INTO allocations (owner, budget_id, category_id, limit_cents) VALUES ($1,$2,$3,$4)',
          [owner, params.id, category, body.limitCents]);
        return category;
      });
      return reply.code(201).send({ categoryId });
    },
  );
};
