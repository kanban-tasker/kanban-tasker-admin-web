import { test } from 'vitest';
import assert from 'node:assert/strict';
import { AppServiceAuth } from './AppServiceAuth';
const start = Date.parse('2026-09-12T15:00:00Z');

const identity = (expiry = start + 3600000, token = 'fixture-api-token') => [
  {
    provider_name: 'aad',
    user_id: 'fixture-user',
    access_token: token,
    expires_on: new Date(expiry).toISOString(),
    user_claims: [{ typ: 'preferred_username', val: 'operator@example.test' }],
  },
];

const response = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

test('hosted auth shares concurrent session reads and only returns the API bearer token', async () => {
  const reads = [];
  const auth = new AppServiceAuth(
    async (path, options) => {
      reads.push(path);
      assert.equal(options.credentials, 'same-origin');
      assert.equal(options.cache, 'no-store');
      assert.equal(options.redirect, 'error');
      return response(identity());
    },
    () => assert.fail('No automatic redirect'),
    () => start,
  );
  await Promise.all([auth.initialize(), auth.initialize(), auth.authorizationHeaders()]);
  assert.deepEqual(reads, ['/.auth/me']);
  assert.equal(auth.isSignedIn(), true);
  assert.equal(auth.accountLabel(), 'operator@example.test');
  assert.deepEqual(await auth.authorizationHeaders(), {
    authorization: 'Bearer fixture-api-token',
  });
});

test('expired token refresh is shared and reread before API use', async () => {
  let refreshed = false;
  const reads = [];
  const auth = new AppServiceAuth(
    async (path) => {
      reads.push(path);
      if (path === '/.auth/refresh') {
        refreshed = true;
        return new Response(null, { status: 204 });
      }
      return response(
        identity(
          refreshed ? start + 3600000 : start - 1,
          refreshed ? 'new-token' : 'expired-token',
        ),
      );
    },
    () => assert.fail('No automatic redirect'),
    () => start,
  );
  const headers = await Promise.all([auth.authorizationHeaders(), auth.authorizationHeaders()]);
  assert.deepEqual(reads, ['/.auth/me', '/.auth/refresh', '/.auth/me']);
  assert.ok(headers.every((value) => value.authorization === 'Bearer new-token'));
});

test('absent, denied, broken or incomplete sessions fail closed without exposing response data', async () => {
  const cases = [
    { get: () => response([], 401), message: /Sign in/ },
    { get: () => response([]), message: /Sign in/ },
    { get: () => response([{ provider_name: 'google' }]), message: /Sign in/ },
    { get: () => response({ detail: 'private-response' }, 403), message: /not permitted/ },
    {
      get: () => response({ detail: 'private-response' }, 503),
      message: /temporarily unavailable/,
    },
    {
      get: () => response([{ provider_name: 'aad', access_token: 'private-token' }]),
      message: /did not supply/,
    },
    { get: () => response({ token: 'private-token' }), message: /session information/ },
    { get: () => new Response('not JSON'), message: /session information/ },
    {
      get: () => {
        throw new Error('private-response');
      },
      message: /could not be checked/,
    },
  ];
  for (const example of cases) {
    const auth = new AppServiceAuth(
      async () => example.get(),
      () => assert.fail('No redirect loop'),
      () => start,
    );
    await assert.rejects(auth.authorizationHeaders(), (error) => {
      assert.match(error.message, example.message);
      assert.doesNotMatch(error.message, /private-response|private-token/);
      return true;
    });
    assert.equal(auth.isSignedIn(), false);
  }
});

test('refresh failures and unchanged expired tokens never send a stale bearer', async () => {
  for (const status of [401, 403, 500, 204]) {
    let refreshes = 0;
    const auth = new AppServiceAuth(
      async (path) => {
        if (path === '/.auth/refresh') {
          refreshes++;
          return new Response(null, { status });
        }
        return response(identity(start - 1));
      },
      () => assert.fail('No redirect loop'),
      () => start,
    );
    await assert.rejects(auth.authorizationHeaders(), /expired|refreshed/);
    assert.equal(refreshes, 1);
    assert.equal(auth.isSignedIn(), false);
  }
});

test('session revalidation drops a removed session instead of retaining cached credentials', async () => {
  let now = start;
  let permitted = true;
  let notifications = 0;
  const auth = new AppServiceAuth(
    async () => response(permitted ? identity() : [], permitted ? 200 : 401),
    () => {},
    () => now,
    () => {
      notifications++;
    },
  );
  await auth.initialize();
  permitted = false;
  now += 61000;
  await assert.rejects(auth.authorizationHeaders(), /Sign in/);
  assert.equal(auth.accountLabel(), null);
  assert.equal(notifications, 2);
  assert.match(auth.errorMessage(), /Sign in/);
});

test('API rejection invalidates the matching token and never restores it from the platform cache', async () => {
  let token = 'rejected-token';
  const auth = new AppServiceAuth(
    async () => response(identity(start + 3600000, token)),
    () => {},
    () => start,
  );
  await auth.initialize();
  auth.rejectAuthorization('Bearer an-older-token');
  assert.equal(
    auth.isSignedIn(),
    true,
    'A late 401 for an older request cannot invalidate a newer session',
  );
  auth.rejectAuthorization('Bearer rejected-token');
  assert.equal(auth.isSignedIn(), false);
  assert.equal(auth.accountLabel(), null);
  await assert.rejects(auth.authorizationHeaders(), /Kanban API rejected/);
  token = 'renewed-token';
  await auth.initialize();
  assert.deepEqual(await auth.authorizationHeaders(), { authorization: 'Bearer renewed-token' });
});

test('hosted sign-in preserves local deep links and rejects external or authentication redirects', () => {
  for (const [path, expected] of [
    ['/jobs?status=failed#attempts', '/jobs?status=failed#attempts'],
    ['//outside.example/path', '/'],
    ['https://outside.example/path', '/'],
    ['/.auth/login/aad', '/'],
    ['/\\outside.example/path', '/'],
  ]) {
    let destination;
    const auth = new AppServiceAuth(
      async () => assert.fail('No session request'),
      (value) => {
        destination = value;
      },
      () => start,
      () => {},
      () => path,
    );
    auth.signIn();
    assert.equal(
      new URL(destination, 'https://billing.test').searchParams.get('post_login_redirect_uri'),
      expected,
    );
  }
});

test('app-only sign-out shares cleanup, clears memory and fences a delayed session response', async () => {
  let release;
  let requestSignal;
  const paths = [];
  let reads = 0;
  let logouts = 0;
  const auth = new AppServiceAuth(
    (path, options) => {
      if (path === '/.auth/logout') {
        logouts++;
        assert.equal(options.redirect, 'manual');
        assert.equal(options.credentials, 'same-origin');
        assert.equal(options.signal.aborted, false);
        return Promise.resolve({ type: 'opaqueredirect', status: 0, ok: false });
      }
      if (logouts) return Promise.resolve(response([]));
      return new Promise((resolve) => {
        reads++;
        requestSignal = options.signal;
        release = resolve;
      });
    },
    (path) => paths.push(path),
    () => start,
  );
  const pending = auth.initialize();
  const signOut = auth.signOut();
  assert.equal(auth.signOut(), signOut);
  assert.equal(auth.signOutState(), 'pending');
  assert.equal(requestSignal.aborted, true);
  release(response(identity(start - 1)));
  await pending;
  await signOut;
  assert.equal(auth.isSignedIn(), false);
  assert.equal(auth.accountLabel(), null);
  await assert.rejects(auth.authorizationHeaders(), /Sign in/);
  assert.equal(reads, 1, 'A late expired session must not refresh or restart reads after logout');
  assert.equal(logouts, 1);
  assert.equal(auth.signOutState(), 'complete');
  assert.deepEqual(paths, []);
  auth.signIn();
  assert.equal(paths[0], '/.auth/login/aad?post_login_redirect_uri=%2F');
});

test('failed or uncertain app sign-out never reports success and supports an explicit retry', async () => {
  for (const failure of ['logout', 'readback', 'still-active']) {
    let fail = true;
    let logouts = 0;
    const auth = new AppServiceAuth(
      async (path) => {
        if (path === '/.auth/logout') {
          logouts++;
          return new Response(null, { status: fail && failure === 'logout' ? 503 : 204 });
        }
        if (fail && failure === 'readback') throw new Error('private-network-error');
        return response(fail && failure === 'still-active' ? identity() : []);
      },
      () => assert.fail('App-only logout must not navigate to Microsoft'),
      () => start,
    );
    await auth.signOut();
    assert.equal(auth.signOutState(), 'failed');
    assert.equal(auth.isSignedIn(), false);
    assert.match(auth.errorMessage(), /could not be confirmed/);
    assert.doesNotMatch(auth.errorMessage(), /private-network/);
    fail = false;
    await auth.signOut();
    assert.equal(logouts, 2);
    assert.equal(auth.signOutState(), 'complete');
    assert.equal(auth.errorMessage(), null);
  }
});
