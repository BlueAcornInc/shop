import { renderRequests } from '../../scripts/crown-account-requests-view.js';
import '../../blocks/crown-account-requests/crown-account-requests.css';

export default { title: 'Crown storefront/Account requests' };

const parts = {
  items: [
    { name: 'Warehouse maintenance parts', status: 'SUBMITTED', updated_at: '2026-12-09T18:00:00Z' },
    { name: 'Dock safety supplies', status: 'UPDATED', updated_at: '2026-12-08T16:30:00Z' },
  ],
};
const history = [
  {
    reference: 'CROWN-STORY-EQUIPMENT',
    receivedAt: '2026-12-10T16:30:00Z',
    payload: { type: 'configured-quote', lines: [{ sku: 'WP-3200', quantity: 2 }] },
  },
  {
    reference: 'CROWN-STORY-RENTAL',
    receivedAt: '2026-12-10T18:00:00Z',
    payload: {
      type: 'rental-quote',
      sku: 'CROWN-POC-WP3200',
      quantity: 1,
      postalCode: '29407',
      sourceCode: 'crown-rental-29407',
      startDate: '2026-12-21',
      endDate: '2026-12-24',
      addOns: ['Delivery'],
    },
  },
];
const paths = ['/customer/login', '/cart', '/build-my-truck', '/rentals'];

function preview(view, options = {}) {
  const block = document.createElement('div');
  block.className = 'crown-account-requests';
  block.style.cssText = 'max-width:1040px;margin:24px auto;padding-inline:16px;font:16px/1.5 Arial,sans-serif;';
  const base = 'https://crown-b2b-demo--scg-crown--blueacorninc.aem.page';
  const links = Object.fromEntries(paths.map((path) => [path, new URL(path, base)]));
  renderRequests(block, { view, signedIn: true, parts, history, links, ...options });
  return block;
}

export const Quotes = () => preview('quotes');
export const Rentals = () => preview('rentals');
export const EmptyQuotes = () => preview('quotes', { parts: { items: [] }, history: [] });
export const SignedOut = () => preview('rentals', { signedIn: false });
