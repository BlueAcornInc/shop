const pending = new Map();
const customerPreviewHost = 'crown-b2b-demo--scg-crown--blueacorninc.aem.page';
const customerAction = 'https://adobeioruntime.net/api/v1/web/35582-dougsdemoapp-stage/default/crown-demo-customer-requests.http';

function commerceSession() {
  const cookie = document.cookie.split(/;\s*/).find((part) => part.startsWith('auth_dropin_user_token='));
  return cookie?.slice('auth_dropin_user_token='.length);
}

export function customerRequestsAvailable() {
  return window.location.hostname === customerPreviewHost;
}

export async function fetchCustomerRequests(signal) {
  const token = commerceSession();
  if (!customerRequestsAvailable() || !token) throw Error('Commerce sign-in required');
  const response = await fetch(customerAction, {
    headers: { Authorization: 'Bearer ' + token },
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  });
  if (!response.ok) throw Error('Request history unavailable');
  const { records } = await response.json();
  return records;
}

const stages = new Map([
  ['crown--scg-crown--blueacorninc.aem.page', '35582-dougsdemoapp-stage'],
  ['crown--scg-crown--blueacorninc.aem.live', '35582-dougsdemoapp'],
  ['crown.blueacornici.shop', '35582-dougsdemoapp'],
]);

const stageOperatorUrl = 'https://experience.adobe.com/#/@icidigitalamerptrsd/in:Pg5bGS2xdufdhZFpEgByPE/commerce/cloud-service/admin/adminuisdk/menu/page/extensionId/35582-dougsdemoapp-stage/';

const accessKey = 'crown-quote-demo-code';
const entryUrl = new URL(window.location.href);
const entryCode = new URLSearchParams(entryUrl.hash.slice(1)).get('crown-demo-access');
if (stages.has(entryUrl.hostname) && entryCode) {
  entryUrl.hash = '';
  history.replaceState(history.state, '', entryUrl);
  if (/^[A-Za-z0-9_-]{32}$/.test(entryCode)) sessionStorage.setItem(accessKey, entryCode);
}

function runtimeActionUrl(host, action) {
  const workspace = stages.get(host);
  return workspace
    ? 'https://adobeioruntime.net/api/v1/web/' + workspace + '/default/' + action + '.http'
    : null;
}

export function quoteRequestsUrl() {
  const host = window.location.hostname;
  if (customerRequestsAvailable()) return customerAction;
  if (['localhost', '127.0.0.1'].includes(host)) return 'http://127.0.0.1:4186/quote-requests';
  return runtimeActionUrl(host, 'crown-demo-quote-submit');
}

export function quoteOperatorUrl() {
  const host = window.location.hostname;
  if (customerRequestsAvailable()) return stageOperatorUrl;
  if (['localhost', '127.0.0.1'].includes(host)) return 'http://127.0.0.1:4186/quote-requests/staging';
  const workspace = stages.get(host);
  if (!workspace) return null;
  if (workspace === '35582-dougsdemoapp-stage') return stageOperatorUrl;
  const app = 'https://' + workspace + '.adobeio-static.net/index.html?view=quotes';
  return 'https://experience.adobe.com/?devMode=true#/custom-apps/?localDevUrl='
    + encodeURIComponent(app);
}

function requestDemoCode() {
  const dialog = document.createElement('dialog');
  const form = document.createElement('form');
  form.method = 'dialog';
  const label = document.createElement('label');
  label.textContent = 'Demo access code ';
  const code = document.createElement('input');
  code.type = 'password';
  code.required = true;
  code.autocomplete = 'off';
  label.append(code);
  const submit = document.createElement('button');
  submit.textContent = 'Continue';
  submit.value = 'continue';
  const cancel = document.createElement('button');
  cancel.textContent = 'Cancel';
  cancel.value = 'cancel';
  cancel.formNoValidate = true;
  form.append(label, submit, cancel);
  dialog.append(form);
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      const result = dialog.returnValue === 'continue' ? code.value.trim() : '';
      dialog.remove();
      resolve(result);
    }, { once: true });
    dialog.showModal();
  });
}

export async function submitCrownQuote(payload) {
  const endpoint = quoteRequestsUrl();
  if (!endpoint) throw Error('Quote service unavailable');
  const token = endpoint === customerAction ? commerceSession() : null;
  if (endpoint === customerAction && !token) throw Error('Commerce sign-in required');
  const key = JSON.stringify(payload);
  const submissionId = pending.get(key) || crypto.randomUUID();
  pending.set(key, submissionId);
  const headers = { 'Content-Type': 'application/json' };
  const hosted = stages.has(window.location.hostname);
  if (token) headers.Authorization = 'Bearer ' + token;
  if (hosted) {
    const code = sessionStorage.getItem(accessKey) || await requestDemoCode();
    if (!code) throw Error('Demo access code required');
    headers['X-Crown-Demo-Code'] = code;
  }
  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ ...payload, submissionId }),
    signal: AbortSignal.timeout(10000),
  });
  if (hosted && response.status === 401) {
    sessionStorage.removeItem(accessKey);
    throw Error('Demo access code rejected');
  }
  if (!response.ok) throw Error('Quote request failed');
  const { reference, receivedAt } = await response.json();
  if (!reference || !receivedAt) throw Error('Quote response incomplete');
  if (hosted) sessionStorage.setItem(accessKey, headers['X-Crown-Demo-Code']);
  pending.delete(key);
  return { reference, receivedAt };
}
