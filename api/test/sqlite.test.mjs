import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { buildApp } from '../src/app.ts';
import { jwtOptions } from '../src/auth/token.ts';
import { Database } from '../src/db/database.ts';

test('wallet isolation, idempotency, and local budget boundaries', async () => {
  const db = new Database(':memory:');
  db.migrate();
  db.migrate();
  const app = buildApp(db, jwtOptions('integration-test-secret-0123456789'));
  await app.ready();
  const tokens = {};
  for (const owner of ['first', 'second']) {
    const credentials = { email: owner + '@example.com', password: 'integration-password' };
    const created = await app.inject({ method: 'POST', url: '/v1/auth/register', payload: credentials });
    assert.equal(created.statusCode, 201, created.body);
    const loggedIn = await app.inject({ method: 'POST', url: '/v1/auth/login', payload: credentials });
    assert.equal(loggedIn.statusCode, 200, loggedIn.body);
    tokens[owner] = loggedIn.json().token;
  }
  const register = (email, password) => app.inject({
    method: 'POST', url: '/v1/auth/register', payload: { email, password },
  });
  assert.equal((await register('FIRST@example.com', 'integration-password')).statusCode, 409);
  assert.equal((await register('short@example.com', '123456789')).statusCode, 400);

  const wrong = await app.inject({
    method: 'POST', url: '/v1/auth/login', payload: { email: 'first@example.com', password: 'incorrect' },
  });
  assert.equal(wrong.statusCode, 401);
  for (const token of ['', 'invalid', app.jwt.sign({ sub: randomUUID() }, { aud: 'other' }),
    app.jwt.sign({ sub: randomUUID(), iat: 100 })]) {
    const response = await app.inject({ url: '/v1/accounts', headers: { authorization: 'Bearer ' + token } });
    assert.equal(response.statusCode, 401);
  }
  const call = async (method, url, payload, status = 200, owner = 'first') => {
    const result = await app.inject({ method, url: '/v1' + url, payload, headers: { authorization: 'Bearer ' + tokens[owner] } });
    assert.equal(result.statusCode, status, result.body);
    return result.json();
  };
  try {
    for (const owner of ['first', 'second']) {
      await call('POST', '/wallet', { timezone: 'America/Caracas' }, 200, owner);
    }
    await call('POST', '/wallet', { timezone: 'UTC' });
    const categories = await call('GET', '/categories');
    assert.equal(categories.length, 7);
    const newCategory = { name: '  Café especial  ', icon: 'pricetag' };
    const createdCategory = await call('POST', '/categories', newCategory, 201);
    assert.equal(createdCategory.name, 'Café especial');
    assert.equal(createdCategory.description, '');
    assert.equal(createdCategory.color, '#2563EB');
    assert.equal((await call('GET', '/categories')).some((row) => row.id === createdCategory.id), true);
    await call('POST', '/categories', { ...newCategory, name: 'CAFE ESPECIAL' }, 409);
    const otherCategory = await call('POST', '/categories', newCategory, 201, 'second');
    assert.notEqual(otherCategory.id, createdCategory.id);
    const account = await call('POST', '/accounts', { name: 'Ahorro', openingCents: 5000 }, 201);
    const budget = await call('POST', '/budgets', { month: '2026-05', interval: 'primera', limitCents: 4000 }, 201);
    await call('POST', '/budgets/' + budget.id + '/allocations', { name: 'Viajes', limitCents: 2000 }, 201);
    const movement = {
      operationId: randomUUID(), accountId: account.id, categoryId: categories[0].id,
      name: 'Café', kind: 'gasto', amountCents: 200,
      occurredAt: '2026-05-16T02:00:00.000Z', paymentMethod: 'efectivo',
    };
    const saved = await call('POST', '/transactions', movement, 201);
    assert.equal((await call('POST', '/transactions', movement, 201)).id, saved.id);
    await call('POST', '/transactions', movement, 404, 'second');
    assert.deepEqual(await call('GET', '/accounts', undefined, 200, 'second'), []);
    assert.equal((await call('GET', '/transactions?search=cafe')).length, 1);
    assert.equal((await call('GET', '/accounts'))[0].balanceCents, 4800);
    assert.equal((await call('GET', '/budgets/' + budget.id)).spentCents, 200);
    const report = await call('GET', '/reports?month=2026-05');
    assert.equal(report.current.expenseCents, 200);
    assert.equal(report.methods[0].key, 'efectivo');

    const accountUrl = '/accounts/' + account.id;
    const movementUrl = '/transactions/' + saved.id;
    const destination = await call('POST', '/accounts', { name: 'Efectivo', openingCents: 100 }, 201);
    const { operationId, ...editable } = movement;
    const edited = { ...editable, accountId: destination.id, kind: 'ingreso', occurredAt: '2026-06-05T15:00:00.000Z' };
    await call('DELETE', accountUrl, undefined, 409);
    await call('DELETE', accountUrl, undefined, 404, 'second');
    await call('PUT', accountUrl, { name: 'Otra', openingCents: 0 }, 404, 'second');
    await call('PUT', movementUrl, edited, 404, 'second');
    await call('DELETE', movementUrl, undefined, 404, 'second');

    const foreign = await call('POST', '/accounts', { name: 'Ajena', openingCents: 0 }, 201, 'second');
    await call('PUT', movementUrl, { ...edited, accountId: foreign.id }, 404);
    const foreignCategories = await call('GET', '/categories', undefined, 200, 'second');
    await call('PUT', movementUrl, { ...editable, categoryId: foreignCategories[0].id }, 404);
    const changed = await call('PUT', movementUrl, edited);
    assert.equal(changed.id, saved.id);
    assert.equal(changed.operationId, operationId);
    assert.equal(changed.amountCents, 200);
    assert.equal(changed.categoryId, null);
    assert.equal((await call('GET', '/reports?month=2026-05')).current.expenseCents, 0);
    assert.equal((await call('GET', '/reports?month=2026-06')).current.incomeCents, 200);

    await call('PUT', '/accounts/' + destination.id, { name: 'Caja', openingCents: 400 });
    const balances = new Map((await call('GET', '/accounts')).map((row) => [row.name, row.balanceCents]));
    assert.equal(balances.get('Ahorro'), 5000);
    assert.equal(balances.get('Caja'), 600);
    await call('DELETE', accountUrl);
    await call('DELETE', movementUrl);
    assert.equal((await call('GET', '/accounts'))[0].balanceCents, 400);
    assert.deepEqual(await call('GET', '/transactions'), []);
  } finally {
    await app.close();
    db.close();
  }
});
