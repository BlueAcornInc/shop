import assert from 'node:assert/strict';
import test from 'node:test';

const branded = 'crown.blueacornici.shop';
const live = 'crown--scg-crown--blueacorninc.aem.live';
const preview = 'crown--scg-crown--blueacorninc.aem.page';
const receipt = { reference: 'CROWN-test', receivedAt: '2026-12-16T12:00:00Z' };
const companyRequired = () => Response.json({ code: 'company_required' }, { status: 403 });
const previousWorker = () => new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
const ok = () => Response.json(receipt);
const denied = () => new Response(null, { status: 401 });
const unavailable = () => new Response(null, { status: 503 });
const inputs = [
  ['company buyer', branded, true, ['customer'], [ok]],
  ['reviewer', branded, false, ['reviewer'], [ok]],
  ['personal account', branded, true, ['customer', 'reviewer'], [companyRequired, ok]],
  ['expired buyer session', branded, true, ['customer'], [denied]],
  ['previous Worker', branded, false, ['reviewer', 'shared'], [previousWorker, ok]],
  ['ambiguous reviewer failure', branded, false, ['reviewer'], [unavailable]],
  ['live Adobe company buyer', live, true, ['customer'], [ok]],
  ['live Adobe guest', live, false, ['shared'], [ok]],
  ['signed-in Adobe preview', preview, true, ['customer'], [ok]],
  ['Adobe shared preview', preview, false, ['shared'], [ok]],
];
for (const [scenario, host, signedIn, routes, replies] of inputs) {
  test(scenario, async (t) => {
    globalThis.window = { location: new URL('https://' + host + '/build-my-truck') };
    globalThis.document = { cookie: signedIn ? 'auth_dropin_user_token=synthetic' : '' };
    globalThis.sessionStorage = { getItem: () => 'demo-code', setItem() {} };
    t.after(() => {
      delete globalThis.window;
      delete globalThis.document;
      delete globalThis.sessionStorage;
    });
    const seen = [];
    const ids = new Set();
    const workspace = host === preview ? '35582-dougsdemoapp-stage' : '35582-dougsdemoapp';
    const root = 'https://adobeioruntime.net/api/v1/web/' + workspace + '/default/';
    const expectations = {
      customer: [root + 'crown-demo-customer-requests.http', { Authorization: 'Bearer synthetic' }],
      reviewer: ['/api/crown/quote-requests', {}],
      shared: [root + 'crown-demo-quote-submit.http', { 'X-Crown-Demo-Code': 'demo-code' }],
    };
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      const route = routes[seen.length];
      assert.ok(route, 'unexpected dispatch');
      const [target, headers] = expectations[route];
      assert.equal(url, target);
      assert.deepEqual(init.headers, { 'Content-Type': 'application/json', ...headers });
      ids.add(JSON.parse(init.body).submissionId);
      seen.push(route);
      return replies[seen.length - 1]();
    });
    const { submitCrownQuote } = await import('../../scripts/crown-quotes.js?' + encodeURIComponent(scenario));
    const call = submitCrownQuote({ type: 'equipment-quote' });
    if (replies.at(-1) === ok) assert.deepEqual(await call, receipt);
    else await assert.rejects(call, /Quote request failed/);
    assert.deepEqual(seen, routes);
    assert.equal(ids.size, 1);
  });
}
