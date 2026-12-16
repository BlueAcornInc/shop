const workspaces = new Map([
  ['crown--scg-crown--blueacorninc.aem.page', '35582-dougsdemoapp-stage'],
  ['crown-b2b-demo--scg-crown--blueacorninc.aem.page', '35582-dougsdemoapp-stage'],
  ['crown--scg-crown--blueacorninc.aem.live', '35582-dougsdemoapp'],
  ['crown.blueacornici.shop', '35582-dougsdemoapp'],
]);

function commerceSession() {
  const cookie = document.cookie.split(/;\s*/).find((part) => part.startsWith('auth_dropin_user_token='));
  return cookie?.slice('auth_dropin_user_token='.length);
}

export function customerRequestsAvailable() {
  return workspaces.has(window.location.hostname);
}

export async function fetchCustomerRequests(signal) {
  const token = commerceSession();
  if (!customerRequestsAvailable() || !token) throw Error('Commerce sign-in required');
  const workspace = workspaces.get(window.location.hostname);
  const endpoint = `https://adobeioruntime.net/api/v1/web/${workspace}/default/crown-demo-customer-requests.http`;
  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  });
  if (!response.ok) throw Error('Request history unavailable');
  const { records } = await response.json();
  return records;
}
