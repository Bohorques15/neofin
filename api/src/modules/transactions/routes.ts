import type { FastifyPluginAsync } from 'fastify';
import type { Database } from '../../db/database.js';
import { cents, id, name, object } from '../../db/schema.js';

const kind = { enum: ['gasto', 'ingreso'] };
const method = { enum: ['efectivo', 'debito', 'credito', 'transferencia'] };
const date = { type: 'string', format: 'date-time' };
const nullableId = { anyOf: [id, { type: 'null' }] };
const optionalText = { type: 'string', maxLength: 1000 };
const input = {
  operationId: id, accountId: id, categoryId: nullableId, incomeCategory: optionalText,
  name, notes: optionalText, kind, amountCents: { ...cents, minimum: 1 },
  occurredAt: date, paymentMethod: method,
};

interface MovementInput {
  operationId: string;
  accountId: string;
  categoryId?: string | null;
  incomeCategory?: string;
  name: string;
  notes?: string;
  kind: 'gasto' | 'ingreso';
  amountCents: number;
  occurredAt: string;
  paymentMethod: string;
}

const movement = object({
  ...input, id, amountCents: { type: 'integer' },
  notes: { ...optionalText, nullable: true },
  incomeCategory: { ...optionalText, nullable: true },
});
const fields = `id, operation_id AS "operationId", account_id AS "accountId",
  category_id AS "categoryId", income_category AS "incomeCategory", name, notes, kind,
  amount_cents AS "amountCents", occurred_at AS "occurredAt", payment_method AS "paymentMethod"`;

export const registerTransactions: FastifyPluginAsync<{ db: Database }> = async (app, { db }) => {
  app.post<{ Body: MovementInput }>('/transactions', {
    schema: {
      body: object(input, ['operationId', 'accountId', 'name', 'kind', 'amountCents', 'occurredAt', 'paymentMethod']),
      response: { 201: movement },
    },
  }, async ({ owner, body }, reply) => {
    const expense = body.kind === 'gasto';
    const result = await db.query(
      `INSERT INTO movements
       (owner, operation_id, account_id, category_id, income_category, name, notes, kind, amount_cents, occurred_at, payment_method)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       ON CONFLICT (owner, operation_id) DO NOTHING RETURNING ${fields}`,
      [owner, body.operationId, body.accountId, expense ? body.categoryId : null,
        expense ? null : body.incomeCategory?.trim(), body.name.trim(), body.notes?.trim(),
        body.kind, expense ? -body.amountCents : body.amountCents, new Date(body.occurredAt).toISOString(), body.paymentMethod],
    );
    const record = result.rows[0] ?? (await db.query(
      `SELECT ${fields} FROM movements WHERE owner = $1 AND operation_id = $2`,
      [owner, body.operationId],
    )).rows[0];
    return reply.code(201).send(record);
  });

  app.get<{ Querystring: { limit: number; offset: number; kind?: string; categoryId?: string; search?: string } }>(
    '/transactions', {
      schema: {
        querystring: object({
          limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
          offset: { type: 'integer', minimum: 0, default: 0 },
          kind, categoryId: id, search: { type: 'string', maxLength: 160 },
        }, []),
        response: { 200: { type: 'array', items: movement } },
      },
    }, async ({ owner, query }) => {
      const result = await db.query(
        `SELECT ${fields} FROM movements WHERE owner = $1
         AND ($2 IS NULL OR kind = $2)
         AND ($3 IS NULL OR category_id = $3)
         AND ($4 IS NULL OR instr(normalized(name || ' ' || payment_method), normalized($4)) > 0)
         ORDER BY occurred_at DESC, id DESC LIMIT $5 OFFSET $6`,
        [owner, query.kind, query.categoryId, query.search?.trim(), query.limit, query.offset],
      );
      return result.rows;
    },
  );
  const { operationId: _operationId, ...updateInput } = input;
  app.put<{ Params: { id: string }; Body: Omit<MovementInput, 'operationId'> }>('/transactions/:id', {
    schema: {
      params: object({ id }),
      body: object(updateInput, ['accountId', 'name', 'kind', 'amountCents', 'occurredAt', 'paymentMethod']),
      response: { 200: movement },
    },
  }, async ({ owner, params, body }, reply) => {
    const expense = body.kind === 'gasto';
    const categoryId = expense ? body.categoryId ?? null : null;
    const result = await db.query(
      `UPDATE movements SET account_id = $3, category_id = $4, income_category = $5,
        name = $6, notes = $7, kind = $8, amount_cents = $9, occurred_at = $10, payment_method = $11
        WHERE owner = $1 AND id = $2
          AND EXISTS (SELECT 1 FROM accounts WHERE owner = $1 AND id = $3)
          AND ($4 IS NULL OR EXISTS (SELECT 1 FROM categories WHERE owner = $1 AND id = $4))
        RETURNING ${fields}`,
      [owner, params.id, body.accountId, categoryId, expense ? null : body.incomeCategory?.trim(),
        body.name.trim(), body.notes?.trim(), body.kind, expense ? -body.amountCents : body.amountCents,
        new Date(body.occurredAt).toISOString(), body.paymentMethod],
    );
    return result.rows[0] ?? reply.code(404).send({ message: 'Transacción, cuenta o categoría no encontrada.' });
  });

  app.delete<{ Params: { id: string } }>('/transactions/:id', {
    schema: { params: object({ id }), response: { 200: object({ id }) } },
  }, async ({ owner, params }, reply) => {
    const result = await db.query('DELETE FROM movements WHERE owner = $1 AND id = $2 RETURNING id', [owner, params.id]);
    return result.rows[0] ?? reply.code(404).send({ message: 'Transacción no encontrada.' });
  });
};
