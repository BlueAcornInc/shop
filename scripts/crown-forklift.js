import { rootLink } from './commerce.js';

let sourceIndex;

export async function getCrownProductSource(sku) {
  if (!sku?.startsWith('CROWN-FL-') && sku !== 'CROWN-POC-WP3200') return null;
  sourceIndex ??= fetch(rootLink('/forklift-product-sources.json'))
    .then((response) => (response.ok ? response.json() : null))
    .then((sheet) => sheet?.data || [])
    .catch(() => []);
  return (await sourceIndex).find((row) => row.sku === sku);
}

// Crown sandbox SKUs encode the buying path. Quote and rental fixtures have zero
// sellable stock, so the storefront and Commerce both guard checkout.
export function forkliftMode(sku = '') {
  if (sku.startsWith('CROWN-FL-R-')) return 'rental';
  if (sku.startsWith('CROWN-FL-RECON-')) return 'reconditioned';
  if (sku.startsWith('CROWN-FL-Q-')) return 'quote';
  return null;
}

export function forkliftAction(mode) {
  return mode === 'rental' ? 'Request rental' : 'Request quote';
}

export function createForkliftInquiry(product, mode) {
  const inquiry = document.createElement('details');
  inquiry.className = 'forklift-inquiry';
  const summary = document.createElement('summary');
  summary.textContent = forkliftAction(mode);
  const form = document.createElement('form');
  const label = document.createElement('label');
  label.textContent = 'Delivery ZIP code';
  const zip = document.createElement('input');
  zip.name = 'postalCode';
  zip.inputMode = 'numeric';
  zip.autocomplete = 'postal-code';
  zip.pattern = '[0-9]{5}';
  zip.required = true;
  label.append(zip);
  const save = document.createElement('button');
  save.textContent = 'Save demo request';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const note = document.createElement('p');
  note.textContent = 'Demo requests stay in this browser.';
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      localStorage.setItem(`crown-forklift-request:${product.sku}`, JSON.stringify({
        sku: product.sku, mode, postalCode: zip.value,
      }));
      status.textContent = 'Demo request saved.';
    } catch {
      status.textContent = 'This browser could not save the demo request.';
    }
  });
  form.append(label, save, note, status);
  inquiry.append(summary, form);
  return inquiry;
}
