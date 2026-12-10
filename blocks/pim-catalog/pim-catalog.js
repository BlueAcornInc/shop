import { rootLink } from '../../scripts/commerce.js';

const PAGE_SIZE = 12;

function element(tag, text, attributes = {}) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
  return node;
}

function externalUrl(input, allowedHosts) {
  try {
    const url = new URL(input);
    return url.protocol === 'https:' && allowedHosts.includes(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

function plainText(input) {
  return typeof input === 'string' ? input.replaceAll(/<[^>]*>/g, ' ').replaceAll(/\s+/g, ' ').trim() : '';
}

function createCard(item) {
  const card = element('article', null, { class: 'pim-catalog-card' });
  const media = element('div', null, { class: 'pim-catalog-media' });
  const placeholder = element('span', 'Product photo unavailable', { class: 'pim-catalog-placeholder' });
  const image = externalUrl(item.image, ['crown.scene7.com', 'shop.crown.com', 'www.crown.com']);
  media.append(placeholder);
  if (image) {
    const img = element('img', null, { alt: '', loading: 'lazy', decoding: 'async' });
    img.addEventListener('load', () => {
      media.classList.add('pim-catalog-has-image');
      placeholder.hidden = true;
      if (item.image_kind === 'family') {
        media.append(element('span', 'Crown family photo', { class: 'pim-catalog-image-caption' }));
      }
    }, { once: true });
    img.addEventListener('error', () => img.remove(), { once: true });
    media.append(img);
    img.src = image;
  }
  card.append(media);
  const summary = element('div', null, { class: 'pim-catalog-summary' });
  summary.append(
    element('p', item.sku, { class: 'pim-catalog-sku' }),
    element('h2', item.name),
    element('p', item.type || 'Uncategorized', { class: 'pim-catalog-type' }),
  );
  const capabilities = item.capabilities?.split('|').filter(Boolean) ?? [];
  if (capabilities.length) {
    const labels = new Map([['Quotable', 'Quote'], ['Rentable', 'Rental'], ['Configurable', 'Configurable']]);
    const list = element('ul', null, { class: 'pim-catalog-capabilities', 'aria-label': 'Product capabilities' });
    capabilities.forEach((value) => {
      if (labels.has(value)) list.append(element('li', labels.get(value)));
    });
    summary.append(list);
  }

  const details = element('details');
  details.append(element('summary', 'Product details', { 'aria-label': 'Product details for ' + item.sku }));
  const description = plainText(item.description);
  if (description && description !== item.name) details.append(element('p', description));
  const specs = element('dl');
  const entries = [
    ['Product family', item.family, 'ProductId'],
    ['Sandbox SKU', item.commerce_sku],
    ...item.attributes,
  ];
  entries.forEach(([label, value, field]) => {
    if (value == null || value === '' || value === 'N/A') return;
    const term = element('dt', label);
    if (field) term.title = field;
    specs.append(term, element('dd', String(value).replaceAll(/\s*\|\s*/g, ', ')));
  });
  details.append(specs);
  const url = externalUrl(item.link, ['shop.crown.com']);
  if (url) details.append(element('a', 'View on Crown’s shop', { href: url, target: '_blank', rel: 'noopener' }));
  summary.append(details);
  card.append(summary);
  return card;
}

export default async function decorate(block) {
  block.replaceChildren(element('p', 'Loading the catalog…', { role: 'status' }));
  let items;
  try {
    const response = await fetch(rootLink('/pim-catalog-data.json'));
    if (!response.ok) throw Error('Catalog HTTP ' + response.status);
    const payload = await response.json();
    items = Array.from(payload.data, (row) => ({
      ...row,
      attributes: JSON.parse(row.attributes || '[]'),
      search: [row.sku, row.name, row.family, row.type].filter(Boolean).join(' ').toLowerCase(),
    }));
  } catch (error) {
    block.replaceChildren(element('p', 'The product catalog is temporarily unavailable.', { role: 'status' }));
    console.warn('Could not load the Crown PIM sample.', error);
    return;
  }

  const categories = [...new Set(items.map((item) => item.type).filter(Boolean))].sort();
  const controls = element('div', null, { class: 'pim-catalog-controls' });
  const searchLabel = element('label', 'Search products');
  const query = element('input', null, { type: 'search', placeholder: 'Name, part number, or family' });
  searchLabel.append(query);
  const categoryLabel = element('label', 'Product type');
  const category = element('select');
  category.append(element('option', 'All product types', { value: '' }));
  categories.forEach((name) => category.append(element('option', name, { value: name })));
  categoryLabel.append(category);
  controls.append(searchLabel, categoryLabel);

  const status = element('p', null, { role: 'status', class: 'pim-catalog-status' });
  const cards = element('div', null, { class: 'pim-catalog-grid' });
  const more = element('button', 'Show more', { type: 'button', class: 'pim-catalog-more' });
  let shown = 0;

  function render(reset) {
    if (reset) {
      shown = 0;
      cards.replaceChildren();
    }
    const term = query.value.trim().toLowerCase();
    const filtered = items.filter((item) => (
      (!category.value || item.type === category.value) && item.search.includes(term)
    ));
    filtered.slice(shown, shown + PAGE_SIZE).forEach((item) => cards.append(createCard(item)));
    shown = Math.min(filtered.length, shown + PAGE_SIZE);
    status.textContent = filtered.length ? `Showing ${shown} of ${filtered.length} products` : 'No matching products';
    more.hidden = shown >= filtered.length;
  }

  query.addEventListener('input', () => render(true));
  category.addEventListener('change', () => render(true));
  more.addEventListener('click', () => {
    const index = shown;
    render(false);
    cards.children[index]?.querySelector('summary')?.focus();
  });
  block.replaceChildren(controls, status, cards, more);
  render(true);
}
