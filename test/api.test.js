import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import { createApp } from '../src/app.js';

let rows = [];
const items = {
  async create(userId, input) {
    const item = { id: randomUUID(), userId, ...input, createdAt: new Date().toISOString() };
    rows.push(item);
    return item;
  },
  list: async (userId) => rows.filter((r) => r.userId === userId),
  get: async (userId, id) => rows.find((r) => r.userId === userId && r.id === id) ?? null,
  async remove(userId, id) {
    const count = rows.length;
    rows = rows.filter((r) => !(r.userId === userId && r.id === id));
    return rows.length < count;
  },
};
const getUser = async (token) => {
  if (token === 'outage') return { data: { user: null }, error: Object.assign(new Error('boom'), { status: 0 }) };
  if (!token.startsWith('token-')) {
    return { data: { user: null }, error: Object.assign(new Error('bad token'), { status: 403 }) };
  }
  return { data: { user: { id: token.slice(6) } }, error: null };
};

let server;
before(async () => {
  server = createApp({ getUser, itemsForToken: () => items, checkDatabase: async () => {} }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
});
after(() => server.close());
beforeEach(() => {
  rows = [];
});

async function call(method, path, { token = 'token-alice', body } = {}) {
  const res = await fetch(`http://localhost:${server.address().port}${path}`, {
    method,
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      ...(body !== undefined && { 'content-type': 'application/json' }),
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const rice = { name: 'Rice', quantity: 5, unit: 'kg', notes: 'Demo item' };

test('health needs no login', async () => {
  assert.deepEqual(await call('GET', '/health', { token: null }), {
    status: 200,
    body: { status: 'ok' },
  });
});

test('create, list, get and delete an item', async () => {
  const created = await call('POST', '/api/v1/items', { body: rice });
  assert.equal(created.status, 201);
  const { id, createdAt, ...rest } = created.body;
  assert.deepEqual(rest, { userId: 'alice', ...rice });

  const listed = { id, ...rice, createdAt };
  assert.deepEqual((await call('GET', '/api/v1/items')).body, { items: [listed] });
  assert.deepEqual((await call('GET', `/api/v1/items/${id}`)).body, listed);
  assert.deepEqual((await call('DELETE', `/api/v1/items/${id}`)).body, { message: 'Item deleted' });
  assert.deepEqual((await call('GET', '/api/v1/items')).body, { items: [] });
});

test('another user cannot see or delete an item', async () => {
  const { id } = (await call('POST', '/api/v1/items', { body: rice })).body;
  const token = 'token-bob';
  assert.deepEqual((await call('GET', '/api/v1/items', { token })).body, { items: [] });
  assert.equal((await call('GET', `/api/v1/items/${id}`, { token })).status, 404);
  assert.equal((await call('DELETE', `/api/v1/items/${id}`, { token })).status, 404);
  assert.equal(rows.length, 1);
});

test('userId in the body is ignored', async () => {
  const res = await call('POST', '/api/v1/items', { body: { ...rice, userId: 'bob' } });
  assert.equal(res.body.userId, 'alice');
});

test('missing or invalid tokens get 401', async () => {
  for (const token of [null, 'garbage']) {
    for (const [method, path] of [
      ['GET', '/api/v1/items'],
      ['POST', '/api/v1/items'],
      ['GET', `/api/v1/items/${randomUUID()}`],
      ['DELETE', `/api/v1/items/${randomUUID()}`],
    ]) {
      const res = await call(method, path, { token });
      assert.equal(res.status, 401);
      assert.deepEqual(res.body, { error: 'UNAUTHORIZED', message: 'Please log in again.' });
    }
  }
});

test('invalid items get 400', async () => {
  const bad = [
    undefined,
    '{bad json',
    {},
    { ...rice, name: '   ' },
    { ...rice, unit: undefined },
    { ...rice, quantity: 0 },
    { ...rice, quantity: -1 },
    { ...rice, quantity: '5' },
    { ...rice, notes: 5 },
  ];
  for (const body of bad) {
    const res = await call('POST', '/api/v1/items', { body });
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error, 'VALIDATION_ERROR');
  }
  assert.equal(rows.length, 0);
});

test('names are trimmed and notes are optional', async () => {
  const res = await call('POST', '/api/v1/items', { body: { name: ' Milk ', quantity: 0.5, unit: 'litre' } });
  assert.equal(res.body.name, 'Milk');
  assert.equal(res.body.notes, '');
});

test('malformed item IDs get 404', async () => {
  const res = await call('GET', '/api/v1/items/item_123');
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, { error: 'NOT_FOUND', message: 'Item not found.' });
});

test('unexpected failures get 500 without details', async (t) => {
  t.mock.method(console, 'error', () => {});
  const res = await call('GET', '/api/v1/items', { token: 'outage' });
  assert.equal(res.status, 500);
  assert.deepEqual(res.body, { error: 'SERVER_ERROR', message: 'Something went wrong.' });
});
