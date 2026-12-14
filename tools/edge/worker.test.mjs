import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest, labelFor } from './worker.js';

const env = {
  ZONE: 'blueacornici.shop',
  SHOP_ROOT_ORIGIN: 'main--shop--blueacorninc.aem.live',
  SHOP_ROOT_AUTH: 'basic',
  SHOP_YOTPO_STAGING_ORIGIN: 'yotpo-v2--shop--blueacorninc.aem.live',
  SHOP_EVIL_ORIGIN: 'example.com',
  BASIC_AUTH: 'user:pw',
};

let fetched;
globalThis.fetch = async (req) => {
  fetched = req;
  return new Response('ok', { status: 200, headers: { age: '5' } });
};

const get = (url, headers = {}) => handleRequest(new Request(url, { headers }), env);

test('labels', () => {
  assert.equal(labelFor('blueacornici.shop', env.ZONE), 'ROOT');
  assert.equal(labelFor('yotpo-staging.blueacornici.shop', env.ZONE), 'YOTPO_STAGING');
  assert.equal(labelFor('blueacornici.shop.evil.com', env.ZONE), null);
  assert.equal(labelFor('a.b.blueacornici.shop', env.ZONE), null);
});

test('routes a subdomain to its origin, stripping auth and age', async () => {
  fetched = null;
  const resp = await get('https://yotpo-staging.blueacornici.shop/products/x?utm=1', { authorization: 'Basic abc' });
  assert.equal(resp.status, 200);
  assert.equal(new URL(fetched.url).hostname, 'yotpo-v2--shop--blueacorninc.aem.live');
  assert.equal(new URL(fetched.url).search, '');
  assert.equal(fetched.headers.get('x-forwarded-host'), 'yotpo-staging.blueacornici.shop');
  assert.equal(fetched.headers.get('authorization'), null);
  assert.equal(resp.headers.get('age'), null);
});

test('unknown subdomain is a 404 with no origin call', async () => {
  fetched = null;
  assert.equal((await get('https://nope.blueacornici.shop/')).status, 404);
  assert.equal(fetched, null);
});

test('rejects an origin outside blueacorninc EDS', async () => {
  assert.equal((await get('https://evil.blueacornici.shop/')).status, 500);
});

test('basic auth on the apex, checked before the origin call', async () => {
  fetched = null;
  assert.equal((await get('https://blueacornici.shop/')).status, 401);
  assert.equal((await get('https://blueacornici.shop/', { authorization: 'Basic d3Jvbmc6cHc=' })).status, 401);
  assert.equal(fetched, null);
  assert.equal((await get('https://blueacornici.shop/', { authorization: `Basic ${btoa('user:pw')}` })).status, 200);
});

test('auth fails closed without the secret', async () => {
  const r = await handleRequest(new Request('https://blueacornici.shop/'), { ...env, BASIC_AUTH: undefined });
  assert.equal(r.status, 401);
});

test('Apple Pay association served without auth', async () => {
  const r = await get('https://blueacornici.shop/.well-known/apple-developer-merchantid-domain-association');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /^7B22/);
});

test('sends the per-site EDS token to the origin', async () => {
  const withTokens = { ...env, AEM_TOKEN_SHOP: 'hlx_shop', AEM_TOKEN_ADYEN: 'hlx_adyen' };
  await handleRequest(new Request('https://yotpo-staging.blueacornici.shop/', { headers: { authorization: 'Basic abc' } }), withTokens);
  assert.equal(fetched.headers.get('authorization'), 'token hlx_shop');
  assert.equal((await import('./worker.js')).siteFor('staging--adyen--blueacorninc.aem.live'), 'ADYEN');
});

test('Adobe-authenticated front door retains product paths and queries', async () => {
  const origin = 'crown--scg-crown--blueacorninc.aem.live';
  const settings = { ...env, SHOP_CROWN_ORIGIN: origin, SHOP_CROWN_AUTH: 'adobe' };
  const url = 'https://crown.blueacornici.shop/products/sample/SKU?ref=demo';
  const result = await handleRequest(new Request(url), settings);
  assert.equal(result.status, 302);
  assert.equal(result.headers.get('location'), `https://${origin}/products/sample/SKU?ref=demo`);
  assert.equal((await handleRequest(new Request(url, { method: 'POST' }), settings)).status, 405);
});

test('manual add, update, remove and restore target one subdomain', async () => {
  const { frontDoorInputs } = await import('./front-door-inputs.mjs');
  const live = { ...env };
  function apply(label, origin = '', remove = false) {
    const { binding, destination } = frontDoorInputs(label, origin, remove);
    live[binding] = destination;
  }
  const path = '/products/example?ref=demo';
  const visit = (label) => handleRequest(new Request(`https://${label}.blueacornici.shop${path}`), live);
  const first = 'https://crown--scg-crown--blueacorninc.aem.live';
  const next = 'https://demo--shop--blueacorninc.aem.live';
  apply('another-demo', next);
  apply('Crown', first);
  assert.equal((await visit('crown')).headers.get('location'), first + path);
  apply('crown', next);
  assert.equal((await visit('crown')).headers.get('location'), next + path);
  apply('crown', '', true);
  apply('crown', '', true);
  assert.equal((await visit('crown')).status, 404);
  assert.equal((await visit('another-demo')).headers.get('location'), next + path);
  assert.equal((await visit('yotpo-staging')).status, 200);
  apply('yotpo-staging', '', true);
  assert.equal((await visit('yotpo-staging')).status, 404);
  apply('crown', first);
  assert.equal((await visit('crown')).headers.get('location'), first + path);
});

test('manual form requires a valid origin only for add/update', async () => {
  const { frontDoorInputs } = await import('./front-door-inputs.mjs');
  for (const origin of ['', 'https://example.com/', 'https://x--shop--blueacorninc.aem.live/?q=1', 'http://x--shop--blueacorninc.aem.live/']) {
    assert.throws(() => frontDoorInputs('crown', origin, false));
  }
  for (const label of ['apps', 'staging', 'root', 'a.b', '-invalid', '']) {
    assert.throws(() => frontDoorInputs(label, '', true));
  }
  assert.deepEqual(frontDoorInputs(' Crown ', 'unused', true), {
    host: 'crown.blueacornici.shop', binding: 'FRONT_DOOR_CROWN', destination: 'removed',
  });
});

test('Crown reviewer proxy requires platform-authenticated email and the dedicated app', async (t) => {
  const host = 'https://crown.blueacornici.shop';
  const origin = 'crown--scg-crown--blueacorninc.aem.live';
  const settings = { ...env, FRONT_DOOR_CROWN: origin, CROWN_ACCESS_AUD: 'crown-app', AEM_TOKEN_SCG_CROWN: 'test-origin-token' };
  const approved = { access: { aud: 'crown-app', getIdentity: async () => ({ email: 'reviewer@example.org' }) } };
  const request = new Request(host + '/build-my-truck?sku=WP3200', { headers: {
    cookie: 'CF_Authorization=visitor', authorization: 'Bearer visitor', 'cf-access-jwt-assertion': 'untrusted',
  } });
  const fetchMock = t.mock.method(globalThis, 'fetch', async (req, init) => {
    assert.equal(req.url, 'https://' + origin + '/build-my-truck?sku=WP3200');
    assert.deepEqual([...req.headers], [['authorization', 'token test-origin-token']]);
    assert.equal(req.redirect, 'manual');
    assert.equal(init.cache, 'no-store');
    return new Response('Crown storefront', { headers: { 'set-cookie': 'origin=value', 'cache-control': 'public' } });
  });
  for (const ctx of [undefined, { access: { ...approved.access, aud: 'other-app' } },
    { access: { ...approved.access, getIdentity: async () => ({}) } }]) {
    assert.equal((await handleRequest(request, settings, ctx)).status, 403);
  }
  assert.equal((await handleRequest(request, { ...settings, FRONT_DOOR_CROWN: 'removed' }, approved)).status, 404);
  assert.equal((await handleRequest(request, { ...settings, AEM_TOKEN_SCG_CROWN: '' }, approved)).status, 503);
  assert.equal((await handleRequest(new Request(host + '/drafts/example'), settings, approved)).status, 404);
  assert.equal((await handleRequest(new Request(host, { method: 'POST' }), settings, approved)).status, 405);
  assert.equal(fetchMock.mock.callCount(), 0);
  const result = await handleRequest(request, settings, approved);
  assert.equal(await result.text(), 'Crown storefront');
  assert.equal(result.headers.get('cache-control'), 'private, no-store');
  assert.equal(result.headers.get('set-cookie'), null);
  fetchMock.mock.mockImplementation(async () => Response.redirect('https://' + origin + '/product/truck?sku=1'));
  assert.equal((await handleRequest(request, settings, approved)).headers.get('location'), host + '/product/truck?sku=1');
  fetchMock.mock.mockImplementation(async () => Response.redirect('https://example.org/'));
  assert.equal((await handleRequest(request, settings, approved)).status, 502);
});

test('Crown quotes use the signed-in reviewer and only forward to the production submit action', async (t) => {
  const host = 'https://crown.blueacornici.shop';
  const endpoint = host + '/api/crown/quote-requests';
  const settings = {
    ...env, FRONT_DOOR_CROWN: 'crown--scg-crown--blueacorninc.aem.live', CROWN_ACCESS_AUD: 'aud',
    AEM_TOKEN_SCG_CROWN: 'site-token', CROWN_QUOTE_SUBMIT_CODE: 'test-code',
  };
  const reviewer = { access: { aud: 'aud', getIdentity: async () => ({ email: 'reviewer@example.test' }) } };
  const body = JSON.stringify({ submissionId: 'original-submission' });
  const post = (origin = host) => new Request(endpoint, {
    method: 'POST', body, headers: { origin, 'content-type': 'application/json', cookie: 'private=1' },
  });
  const upstream = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://adobeioruntime.net/api/v1/web/35582-dougsdemoapp/default/crown-demo-quote-submit.http');
    assert.equal(init.headers['X-Crown-Demo-Code'], 'test-code');
    assert.equal(init.headers.cookie, undefined);
    assert.equal(await new Response(init.body).text(), body);
    return Response.json({ reference: 'example' }, { status: 201 });
  });
  assert.equal((await handleRequest(post(), settings, {})).status, 403);
  assert.equal((await handleRequest(post('https://example.test'), settings, reviewer)).status, 403);
  assert.equal((await handleRequest(new Request(endpoint), settings, reviewer)).status, 405);
  assert.equal(upstream.mock.callCount(), 0);
  const result = await handleRequest(post(), settings, reviewer);
  assert.equal(result.status, 201);
  assert.deepEqual(await result.json(), { reference: 'example' });
  assert.equal(upstream.mock.callCount(), 1);
});
