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
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  });
  if (!response.ok) throw Error('Request history unavailable');
  const { records } = await response.json();
  return records;
}
