import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../db/database.js';
import { id, object } from '../../db/schema.js';

const integer = { type: 'integer' };
const text = { type: 'string' };
const totals = object({ incomeCents: integer, expenseCents: integer, count: integer, incomeCount: integer, expenseCount: integer });
const segment = object({ key: text, expenseCents: integer });
const array = (items: unknown) => ({ type: 'array', items });
const report = object({
  month: text, current: totals, previous: totals,
  categories: array(segment), methods: array(segment),
  trend: array(object({ month: text, expenseCents: integer })),
  topExpenses: array(object({ id, name: text, expenseCents: integer })),
  compliance: array(object({ month: text, limitCents: integer, expenseCents: integer })),
});

export const registerReports: FastifyPluginAsync<{ db: Database }> = async (app, { db }) => {
  app.get<{ Querystring: { month?: string } }>('/reports', {
    schema: {
      querystring: object({ month: { type: 'string', pattern: '^[1-9][0-9]{3}-(0[1-9]|1[0-2])$' } }, []),
      response: { 200: report },
    },
  }, async ({ owner, query }, reply) => {
    const { rows } = await db.query(
      `WITH wallet AS (
         SELECT owner, timezone, COALESCE($2 || '-01', date(local_date($3, timezone), 'start of month')) AS month
         FROM wallets WHERE owner = $1
       ), scoped_movements AS (
         SELECT m.*, date(local_date(m.occurred_at, w.timezone), 'start of month') AS month
         FROM wallet w JOIN movements m USING (owner)
         WHERE local_date(m.occurred_at, w.timezone) >= date(w.month, '-11 months')
           AND local_date(m.occurred_at, w.timezone) < date(w.month, '+1 month')
       ), monthly AS (
         SELECT month, COALESCE(sum(amount_cents) FILTER (WHERE kind = 'ingreso'), 0) AS income,
           COALESCE(sum(-amount_cents) FILTER (WHERE kind = 'gasto'), 0) AS expense, count(*) AS count,
           count(*) FILTER (WHERE kind = 'ingreso') AS income_count,
           count(*) FILTER (WHERE kind = 'gasto') AS expense_count
         FROM scoped_movements GROUP BY month
       ), expenses AS (
         SELECT m.* FROM scoped_movements m JOIN wallet w USING (month) WHERE m.kind = 'gasto'
       )
       SELECT substr(w.month, 1, 7) AS month,
         json_object('incomeCents', COALESCE(c.income,0), 'expenseCents', COALESCE(c.expense,0),
           'count', COALESCE(c.count,0), 'incomeCount', COALESCE(c.income_count,0),
           'expenseCount', COALESCE(c.expense_count,0)) AS current,
         json_object('incomeCents', COALESCE(p.income,0), 'expenseCents', COALESCE(p.expense,0),
           'count', COALESCE(p.count,0), 'incomeCount', COALESCE(p.income_count,0),
           'expenseCount', COALESCE(p.expense_count,0)) AS previous,
         COALESCE((SELECT json_group_array(json_object('key', key, 'expenseCents', "expenseCents") ORDER BY "expenseCents" DESC, key) FROM (
           SELECT COALESCE(category_id, 'sin-categoria') AS key, sum(-amount_cents) AS "expenseCents"
           FROM expenses GROUP BY 1) s), '[]') AS categories,
         COALESCE((SELECT json_group_array(json_object('key', key, 'expenseCents', "expenseCents") ORDER BY "expenseCents" DESC, key) FROM (
           SELECT payment_method AS key, sum(-amount_cents) AS "expenseCents"
           FROM expenses GROUP BY 1) s), '[]') AS methods,
         COALESCE((SELECT json_group_array(json_object('month', substr(m.month, 1, 7),
           'expenseCents', m.expense) ORDER BY m.month) FROM monthly m), '[]') AS trend,
         COALESCE((SELECT json_group_array(json_object('id', id, 'name', name, 'expenseCents', "expenseCents") ORDER BY "expenseCents" DESC, id) FROM (
           SELECT id, name, -amount_cents AS "expenseCents" FROM expenses ORDER BY amount_cents, id LIMIT 5
         ) t), '[]') AS "topExpenses",
         COALESCE((SELECT json_group_array(json_object('month', substr(b.month, 1, 7),
           'limitCents', b.limit_cents, 'expenseCents', COALESCE(m.expense,0)) ORDER BY b.month)
           FROM budgets b LEFT JOIN monthly m USING (month)
           WHERE b.owner = w.owner AND b.period = 'mensual'
             AND b.month BETWEEN date(w.month, '-11 months') AND w.month), '[]') AS compliance
       FROM wallet w LEFT JOIN monthly c ON c.month = w.month
       LEFT JOIN monthly p ON p.month = date(w.month, '-1 month')`,
      [owner, query.month ?? null, new Date().toISOString()],
    );
    const row = rows[0];
    if (!row) return reply.code(404).send({ message: 'Cartera no disponible.' });
    return {
      month: row.month,
      ...Object.fromEntries(['current', 'previous', 'categories', 'methods', 'trend', 'topExpenses', 'compliance']
        .map((key) => [key, JSON.parse(String(row[key]))])),
    };
  });
};
