const pending = new Map();
const regularPreview = 'crown--scg-crown--blueacorninc.aem.page';
const stages = new Map([
  [regularPreview, '35582-dougsdemoapp-stage'],
  ['crown--scg-crown--blueacorninc.aem.live', '35582-dougsdemoapp'],
  ['crown.blueacornici.shop', '35582-dougsdemoapp'],
]);

const stageOperatorUrl = 'https://experience.adobe.com/#/@icidigitalamerptrsd/in:Pg5bGS2xdufdhZFpEgByPE/commerce/cloud-service/admin/adminuisdk/menu/page/extensionId/35582-dougsdemoapp-stage/';

const accessKey = 'crown-quote-demo-code';
const entryUrl = new URL(window.location.href);
const entryCode = new URLSearchParams(entryUrl.hash.slice(1)).get('crown-demo-access');
if (stages.has(entryUrl.hostname) && entryCode) {
  entryUrl.hash = '';
  window.history.replaceState(window.history.state, '', entryUrl);
  if (/^[A-Za-z0-9_-]{32}$/.test(entryCode)) sessionStorage.setItem(accessKey, entryCode);
}

function runtimeActionUrl(host, action) {
  const workspace = stages.get(host);
  return workspace
    ? `https://adobeioruntime.net/api/v1/web/${workspace}/default/${action}.http`
    : null;
}

export function quoteRequestsUrl() {
  const host = window.location.hostname;
  if (['localhost', '127.0.0.1'].includes(host)) return 'http://127.0.0.1:4186/quote-requests';
  return runtimeActionUrl(host, 'crown-demo-quote-submit');
}

export function quoteOperatorUrl() {
  const host = window.location.hostname;
  if (['localhost', '127.0.0.1'].includes(host)) return 'http://127.0.0.1:4186/quote-requests/staging';
  const workspace = stages.get(host);
  if (!workspace) return null;
  if (workspace === '35582-dougsdemoapp-stage') return stageOperatorUrl;
  const app = `https://${workspace}.adobeio-static.net/index.html?view=quotes`;
  const shell = 'https://experience.adobe.com/?devMode=true#/custom-apps/?localDevUrl=';
  return `${shell}${encodeURIComponent(app)}`;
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

function commerceToken() {
  const cookie = document.cookie.split(/;\s*/).find((part) => part.startsWith('auth_dropin_user_token='));
  return cookie?.slice('auth_dropin_user_token='.length);
}

function chooseQuoteAccess() {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Submit your quote');
  const message = document.createElement('p');
  message.textContent = 'Sign in to save this request to your company account.';
  const signIn = document.createElement('a');
  signIn.href = '/customer/login';
  signIn.target = '_blank';
  signIn.rel = 'noopener';
  signIn.textContent = 'Sign in to Crown (new tab)';
  const proceed = document.createElement('button');
  proceed.textContent = 'Continue after sign-in';
  proceed.onclick = () => {
    if (commerceToken()) dialog.close('buyer');
    else message.textContent = 'Finish signing in to Crown, then select Continue.';
  };
  const guest = document.createElement('button');
  guest.textContent = 'Use a demo code instead';
  guest.onclick = () => dialog.close('guest');
  const cancel = document.createElement('button');
  cancel.textContent = 'Cancel';
  cancel.onclick = () => dialog.close();
  dialog.append(message, signIn, proceed, guest, cancel);
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      const choice = dialog.returnValue;
      dialog.remove();
      resolve(choice);
    }, { once: true });
    dialog.showModal();
  });
}

export async function submitCrownQuote(payload) {
  const endpoint = quoteRequestsUrl();
  if (!endpoint) throw Error('Quote service unavailable');
  const key = JSON.stringify(payload);
  const submissionId = pending.get(key) || crypto.randomUUID();
  pending.set(key, submissionId);
  const host = window.location.hostname;
  const hosted = stages.has(host);
  const post = (url, headers) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ ...payload, submissionId }),
    signal: AbortSignal.timeout(10000),
  });
  const postBuyer = async (token) => {
    const url = runtimeActionUrl(host, 'crown-demo-customer-requests');
    const result = await post(url, { Authorization: `Bearer ${token}` });
    if (result.status === 403 && (await result.clone().json()).code === 'company_required') {
      return null;
    }
    return result;
  };
  const token = hosted && commerceToken();
  let response = token ? await postBuyer(token) : null;
  if (!response && host === 'crown.blueacornici.shop') {
    response = await post('/api/crown/quote-requests', {});
    // The previous Worker rejects POST before dispatch and advertises GET and HEAD.
    if (response.status === 405 && response.headers.get('Allow') === 'GET, HEAD') response = null;
  }
  if (!response && hosted && !token && !sessionStorage.getItem(accessKey)) {
    const choice = await chooseQuoteAccess();
    if (!choice) throw Error('Quote submission cancelled');
    if (choice === 'buyer') response = await postBuyer(commerceToken());
  }
  if (!response) {
    const headers = {};
    if (hosted) {
      const code = sessionStorage.getItem(accessKey) || await requestDemoCode();
      if (!code) throw Error('Demo access code required');
      headers['X-Crown-Demo-Code'] = code;
    }
    response = await post(endpoint, headers);
    if (hosted && response.status === 401) {
      sessionStorage.removeItem(accessKey);
      throw Error('Demo access code rejected');
    }
    if (hosted && response.ok) sessionStorage.setItem(accessKey, headers['X-Crown-Demo-Code']);
  }
  if (!response.ok) throw Error('Quote request failed');
  const { reference, receivedAt } = await response.json();
  if (!reference || !receivedAt) throw Error('Quote response incomplete');
  pending.delete(key);
  return { reference, receivedAt };
}
