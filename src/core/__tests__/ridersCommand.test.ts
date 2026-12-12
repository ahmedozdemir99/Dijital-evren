import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ridersLinkFragment, parseUpcomingRidersDate, requestUpcomingRidersDate, RIDERS_COMMAND_ENDPOINT,
} from '../services/ridersCommand.ts';

const token = 'a'.repeat(64);
const future = '2099-05-12T06:30:00.000Z';

test('Riders handoff understands only a dedicated hash with a lowercase hexadecimal token', () => {
  assert.equal(ridersLinkFragment('#riders-link=' + token), token);
  assert.equal(ridersLinkFragment('#takvim'), undefined);
  assert.equal(ridersLinkFragment('?riders-link=' + token), undefined);
  assert.equal(ridersLinkFragment('#riders-link=' + token.toUpperCase()), null);
  assert.equal(ridersLinkFragment('#riders-link=' + token + '&another=1'), null);
});

test('an absent, invalid or elapsed date produces no card', () => {
  assert.equal(parseUpcomingRidersDate({ startsAt: future, location: 'not shown' }, 0), future);
  for (const value of [null, {}, { startsAt: null }, { startsAt: 'tomorrow' }, { startsAt: '2000-01-01T00:00:00' }]) {
    assert.equal(parseUpcomingRidersDate(value, 0), null);
  }
  assert.equal(parseUpcomingRidersDate({ startsAt: future }, Date.parse(future)), null);
});

test('Riders request confines the credential to the intended origin and handles revocation', async t => {
  let status = 200;
  const fetch = t.mock.method(globalThis, 'fetch', async (url: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(url, RIDERS_COMMAND_ENDPOINT);
    assert.equal(init?.method, 'GET');
    assert.deepEqual(init?.headers, { Authorization: 'Bearer ' + token });
    assert.equal(init?.credentials, 'omit');
    assert.equal(init?.cache, 'no-store');
    assert.equal(init?.referrerPolicy, 'no-referrer');
    assert.equal(init?.redirect, 'error');
    return status === 200
      ? new Response(JSON.stringify({ startsAt: future, location: 'not returned' }))
      : new Response(null, { status });
  });
  const signal = new AbortController().signal;
  assert.deepEqual(await requestUpcomingRidersDate(token, signal), { startsAt: future, invalid: false });
  status = 401;
  assert.deepEqual(await requestUpcomingRidersDate(token, signal), { startsAt: null, invalid: true });
  status = 503;
  assert.deepEqual(await requestUpcomingRidersDate(token, signal), { startsAt: null, invalid: false });
  assert.deepEqual(await requestUpcomingRidersDate('invalid', signal), { startsAt: null, invalid: true });
  assert.equal(fetch.mock.callCount(), 3);
});
