import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { createApp } from '../src/app.js';
import { createAuthService } from '../src/auth/service.js';

// Real Supabase client and routes; only the network to Supabase is stubbed.
let reply;
let requests = [];
const stubFetch = async (url, init) => {
  requests.push({ url: new URL(url), body: init.body, headers: new Headers(init.headers) });
  return new Response(reply.status === 204 ? null : JSON.stringify(reply.body), {
    status: reply.status,
    headers: { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' },
  });
};
const createAuthClient = () =>
  createClient('http://supabase.test', 'key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: stubFetch },
  });

const user = { id: 'u1', email: 'a@example.com', identities: [{}] };
const session = {
  access_token: 'access', refresh_token: 'refresh', token_type: 'bearer',
  expires_in: 3600, expires_at: 1800000000, user,
};
const loggedIn = {
  user: { id: 'u1', email: 'a@example.com' },
  accessToken: 'access', refreshToken: 'refresh', expiresAt: '2027-01-15T08:00:00.000Z',
};
const credentials = { email: ' a@example.com ', password: 'Test@1234' };

let server;
before(async () => {
  const app = createApp({
    auth: createAuthService({ createAuthClient, admin: createAuthClient() }),
    getUser: async () => ({ data: { user }, error: null }),
    itemsForToken: () => ({}),
    checkDatabase: async () => {},
  });
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
});
after(() => server.close());

async function post(path, body, supabaseReply, headers = {}) {
  reply = supabaseReply;
  requests = [];
  const res = await fetch(`http://localhost:${server.address().port}/api/v1/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const failure = (status, code) => ({ status, body: { code, message: code } });

test('login returns tokens', async () => {
  const res = await post('login', credentials, { status: 200, body: session });
  assert.deepEqual(res, { status: 200, body: loggedIn });
  assert.equal(JSON.parse(requests[0].body).email, 'a@example.com');
});

test('register logs in, or asks for email confirmation', async () => {
  const now = await post('register', credentials, { status: 200, body: session });
  assert.deepEqual(now, { status: 201, body: { ...loggedIn, emailConfirmationRequired: false } });

  const later = await post('register', credentials, { status: 200, body: user });
  assert.equal(later.status, 201);
  assert.equal(later.body.accessToken, null);
  assert.equal(later.body.emailConfirmationRequired, true);
});

test('refresh returns new tokens', async () => {
  const res = await post('refresh', { refreshToken: 'old' }, { status: 200, body: session });
  assert.deepEqual(res, { status: 200, body: loggedIn });
  assert.equal(JSON.parse(requests[0].body).refresh_token, 'old');
});

test('logout ends the current session and needs a token', async () => {
  const res = await post('logout', {}, { status: 204 }, { authorization: 'Bearer access' });
  assert.deepEqual(res, { status: 200, body: { message: 'Logged out' } });
  assert.equal(requests[0].url.searchParams.get('scope'), 'local');
  assert.equal(requests[0].headers.get('authorization'), 'Bearer access');

  assert.equal((await post('logout', {}, { status: 204 })).status, 401);
});

test('missing fields get 400 without calling Supabase', async () => {
  for (const [path, body] of [
    ['register', {}],
    ['login', { email: 'a@example.com' }],
    ['login', { email: ' ', password: 'x' }],
    ['refresh', {}],
  ]) {
    const res = await post(path, body, { status: 200, body: session });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'VALIDATION_ERROR');
    assert.equal(requests.length, 0);
  }
});

test('Supabase errors become clear API errors', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const [path, from, status, error] of [
    ['login', failure(400, 'invalid_credentials'), 401, 'INVALID_CREDENTIALS'],
    ['login', failure(400, 'email_not_confirmed'), 403, 'EMAIL_NOT_CONFIRMED'],
    ['login', failure(429, 'over_request_rate_limit'), 429, 'TOO_MANY_REQUESTS'],
    ['login', failure(500, 'unexpected_failure'), 500, 'SERVER_ERROR'],
    ['register', failure(422, 'user_already_exists'), 409, 'EMAIL_EXISTS'],
    ['register', failure(422, 'weak_password'), 400, 'VALIDATION_ERROR'],
    ['refresh', failure(400, 'refresh_token_not_found'), 401, 'UNAUTHORIZED'],
    ['refresh', failure(400, 'validation_failed'), 401, 'UNAUTHORIZED'],
  ]) {
    const res = await post(path, { ...credentials, refreshToken: 'old' }, from);
    assert.equal(res.status, status, error);
    assert.equal(res.body.error, error);
  }
});
