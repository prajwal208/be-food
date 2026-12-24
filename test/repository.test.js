import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { createItemsRepository } from '../src/items/repository.js';

const row = {
  id: 'i1', user_id: 'alice', name: 'Rice', quantity: 5, unit: 'kg', notes: '', created_at: 'now',
};

// Real Supabase client with a stubbed network, to check the requests it sends.
function setup(status, body) {
  const requests = [];
  const fetch = async (url, init) => {
    requests.push({ url: new URL(url), method: init.method, body: init.body, headers: new Headers(init.headers) });
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  };
  const client = createClient('http://supabase.test', 'key', {
    accessToken: async () => 'user-token',
    global: { fetch },
  });
  return { repo: createItemsRepository(client), requests };
}

test('list, get and remove are always scoped to the user', async () => {
  const { repo, requests } = setup(200, [row]);
  assert.equal((await repo.list('alice'))[0].userId, 'alice');
  assert.equal((await repo.get('alice', 'i1')).name, 'Rice');
  assert.equal(await repo.remove('alice', 'i1'), true);

  assert.deepEqual(requests.map((r) => r.method), ['GET', 'GET', 'DELETE']);
  for (const { headers } of requests) assert.equal(headers.get('authorization'), 'Bearer user-token');
  for (const { url } of requests) assert.equal(url.searchParams.get('user_id'), 'eq.alice');
  for (const { url } of requests.slice(1)) assert.equal(url.searchParams.get('id'), 'eq.i1');
});

test('create stores the owner', async () => {
  const { repo, requests } = setup(201, row);
  await repo.create('alice', { name: 'Rice', quantity: 5, unit: 'kg', notes: '' });
  assert.equal(JSON.parse(requests[0].body).user_id, 'alice');
});

test('no match means null or false, and database errors throw', async () => {
  const empty = setup(200, []).repo;
  assert.equal(await empty.get('alice', 'i1'), null);
  assert.equal(await empty.remove('alice', 'i1'), false);
  await assert.rejects(setup(400, { message: 'nope' }).repo.list('alice'), /nope/);
});
