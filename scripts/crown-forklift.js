import { rootLink } from './commerce.js';
import { quoteRequestsUrl, submitCrownQuote } from './crown-quotes.js';
import { readRentalContext } from './rental-context.js';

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
  form.append(label);
  const endpoint = quoteRequestsUrl();
  const rental = mode === 'rental';
  const params = new URL(window.location.href).searchParams;
  const context = readRentalContext(params);
  const requestedSource = params.get('sourceCode');
  const sourceCode = rental && ['29407', '10108'].includes(context.postalCode)
    && requestedSource === `crown_demo_${context.postalCode}` ? requestedSource : null;
  if (rental && context.postalCode) {
    zip.value = context.postalCode;
    inquiry.open = true;
  }
  if (sourceCode) {
    zip.readOnly = true;
    const source = document.createElement('p');
    source.textContent = `Demo inventory source · ${context.postalCode}`;
    const change = document.createElement('a');
    change.href = rootLink(`/rentals?${params}`);
    change.textContent = 'Change rental location';
    form.prepend(source, change);
  }
  if (endpoint) {
    const field = (title, name, type, attributes) => {
      const wrapper = document.createElement('label');
      wrapper.textContent = title;
      const input = document.createElement('input');
      Object.assign(input, { name, type, ...attributes });
      wrapper.append(input);
      form.append(wrapper);
    };
    field('Quantity', 'quantity', 'number', { required: true, min: 1, max: 99, value: 1 });
    if (rental) {
      field('Rental start date', 'startDate', 'date', { required: true, value: context.startDate });
      field('Estimated rental end date', 'endDate', 'date', { required: true, value: context.endDate });
      field('Add-ons (optional)', 'addOns', 'text', { maxLength: 120 });
    }
  }
  const save = document.createElement('button');
  save.textContent = endpoint ? 'Record demo quote' : 'Save demo request';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const note = document.createElement('p');
  note.textContent = endpoint ? 'Demo only. No dealer is contacted.' : 'Demo requests stay in this browser.';
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (endpoint) {
      if (save.disabled) return;
      const fields = new FormData(form);
      const payload = {
        type: rental ? 'rental-quote' : 'equipment-quote',
        sku: product.sku,
        postalCode: zip.value,
        quantity: Number(fields.get('quantity')),
        ...(rental ? {
          startDate: fields.get('startDate'),
          endDate: fields.get('endDate'),
          addOns: String(fields.get('addOns')).split(',').map((value) => value.trim()).filter(Boolean),
          ...(sourceCode ? { sourceCode } : {}),
        } : {}),
      };
      if (rental && payload.endDate < payload.startDate) {
        status.textContent = 'The estimated end date must be on or after the start date.';
        return;
      }
      save.disabled = true;
      try {
        const { reference } = await submitCrownQuote(payload);
        status.textContent = 'Demo request recorded. Reference ' + reference;
      } catch (error) {
        status.textContent = error.message === 'Commerce sign-in required'
          ? 'Sign in to My Account before submitting a request.'
          : 'The quote service could not record this request. Try again.';
      } finally {
        save.disabled = false;
      }
      return;
    }
    try {
      localStorage.setItem(`crown-forklift-request:${product.sku}`, JSON.stringify({
        sku: product.sku, mode, postalCode: zip.value,
      }));
      status.textContent = 'Demo request saved.';
    } catch {
      status.textContent = 'This browser could not save the demo request.';
    }
  });
  form.append(save, note, status);
  inquiry.append(summary, form);
  return inquiry;
}
