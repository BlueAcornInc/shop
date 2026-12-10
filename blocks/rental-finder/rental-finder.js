import { search } from '@dropins/storefront-product-discovery/api.js';
import { getProductLink } from '../../scripts/commerce.js';
import { forkliftMode, getCrownProductSource } from '../../scripts/crown-forklift.js';
import { readRentalContext, rentalFields, writeRentalContext } from '../../scripts/rental-context.js';
import '../../scripts/initializers/search.js';

const CATEGORY_ID = '14';
const truckTypes = [
  ['Pallet trucks', /pallet (jack|truck)/i],
  ['Reach trucks', /reach truck/i],
  ['Order pickers', /order picker|turret truck/i],
  ['Counterbalance forklifts', /counterbalance|internal combustion/i],
];

function text(tag, value, className) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value) element.textContent = value;
  return element;
}

function spec(product, source, attributes, label) {
  const attribute = product.attributes?.find(
    ({ name, value }) => attributes.includes(name) && value,
  );
  return attribute?.value || source?.specifications?.find(([key]) => label.test(key))?.[1] || '';
}

async function rentalItem(product) {
  const source = await getCrownProductSource(product.sku);
  const type = spec(product, source, ['truck_type'], /^truck type$/i)
    || truckTypes.find(([, name]) => name.test(product.name))?.[0];
  const capacity = spec(product, source, ['max_load_capacity', 'capacity'], /^(max(imum)? )?(load )?capacity$/i);
  const lift = spec(product, source, ['maximum_lift_height', 'max_lift_height'], /^(max(imum)? )?lift height$/i);
  const application = spec(product, source, ['application'], /^application$/i);
  const environment = spec(product, source, ['environment'], /^environment$/i);
  return {
    ...product,
    type,
    capacity,
    lift,
    application,
    environment,
    photo: source?.photos?.[0] || product.images?.[0]?.url,
  };
}

function productRow(item, context) {
  const row = text('li', null, 'rental-result');
  const photo = text('div', null, 'rental-result-photo');
  if (item.photo) {
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = item.photo;
    photo.append(image);
  }
  const details = text('div', null, 'rental-result-details');
  const name = item.name.replace(/^Rental\s+/i, '');
  const target = new URL(getProductLink(item.urlKey, item.sku), window.location.origin);
  writeRentalContext(target.searchParams, context);
  const heading = text('h3');
  const nameLink = text('a', name);
  nameLink.href = target.href;
  heading.append(nameLink);
  if (item.type) details.append(text('p', item.type, 'rental-result-type'));
  details.append(heading);
  const specs = text('dl', null, 'rental-result-specs');
  [
    ['Capacity', item.capacity],
    ['Lift height', item.lift],
    item.application ? ['Application', item.application] : ['Environment', item.environment],
  ].forEach(([label, value]) => {
    if (!value) return;
    const pair = text('div');
    pair.append(text('dt', label), text('dd', value));
    specs.append(pair);
  });
  if (specs.childElementCount) details.append(specs);
  const action = text('div', null, 'rental-result-action');
  const quote = text('a', 'Request rental quote', 'rental-quote-link');
  quote.href = target.href;
  quote.setAttribute('aria-label', `Request rental quote for ${name}`);
  action.append(text('p', 'Crown will confirm availability'), quote);
  row.append(photo, details, action);
  return row;
}

export default async function decorate(block) {
  const content = block.firstElementChild?.firstElementChild;
  const hero = text('div', null, 'rental-hero');
  if (content) hero.append(...content.children);

  const ui = document.createRange().createContextualFragment(`
    <form class="rental-search" aria-label="Find rental equipment">
      <label class="rental-zip">
        <span>Jobsite ZIP code</span>
        <input name="postalCode" type="text" inputmode="numeric" autocomplete="postal-code"
          pattern="[0-9]{5}" maxlength="5" placeholder="e.g. 45869" required>
      </label>
      <fieldset class="rental-dates" aria-label="Rental dates">
        <label><span>Start date</span><input name="startDate" type="date" required></label>
        <label><span>Estimated end date</span><input name="endDate" type="date" required></label>
      </fieldset>
      <button class="rental-search-submit" type="submit">Find rental equipment</button>
    </form>
    <section class="rental-results" aria-labelledby="rental-results-heading" id="rental-results">
      <div class="rental-results-bar">
        <div>
          <h2 id="rental-results-heading" tabindex="-1">Rental equipment</h2>
          <p class="rental-results-summary" role="status">Loading rental equipment…</p>
        </div>
        <label class="rental-filter">Truck type
          <select aria-label="Filter by truck type" disabled><option value="">All truck types</option></select>
        </label>
      </div>
      <ul class="rental-result-list" role="list"></ul>
      <p class="rental-help">Need help choosing? <a href="tel:+18777685438">Call Crown’s rental team</a></p>
    </section>
  `);
  const form = ui.querySelector('form');
  const heading = ui.querySelector('h2');
  const summary = ui.querySelector('.rental-results-summary');
  const results = ui.querySelector('.rental-result-list');
  const filter = ui.querySelector('select');
  const fields = form.elements;
  let context = readRentalContext(new URL(window.location.href).searchParams);
  let items;
  rentalFields.forEach((field) => { fields[field].value = context[field]; });
  fields.endDate.min = context.startDate;
  const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

  const render = () => {
    if (!items) return;
    const matches = items.filter((item) => !filter.value || item.type === filter.value);
    const count = matches.length
      ? `${matches.length} rental ${matches.length === 1 ? 'option' : 'options'}`
      : 'No rental options in this category';
    const { postalCode, startDate, endDate } = context;
    summary.textContent = postalCode && startDate && endDate
      ? `${count} · ${postalCode} · ${dateLabel.formatRange(new Date(startDate), new Date(endDate))}` : count;
    results.replaceChildren(...matches.map((item) => productRow(item, context)));
  };

  fields.startDate.addEventListener('change', () => {
    fields.endDate.min = fields.startDate.value;
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    context = readRentalContext(new FormData(form));
    const url = new URL(window.location.href);
    writeRentalContext(url.searchParams, context);
    window.history.replaceState(window.history.state, '', url);
    render();
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  });
  filter.addEventListener('change', render);
  hero.append(form);
  block.replaceChildren(hero, ui);

  try {
    const result = await search({
      scope: 'crown-rentals',
      phrase: '',
      currentPage: 1,
      pageSize: 50,
      sort: [{ attribute: 'position', direction: 'DESC' }],
      filter: [
        { attribute: 'categoryIds', eq: CATEGORY_ID },
        { attribute: 'visibility', in: ['Search', 'Catalog, Search'] },
      ],
    });
    items = await Promise.all(result.items.filter((item) => forkliftMode(item.sku) === 'rental').map(rentalItem));
    const types = [...new Set(items.map(({ type }) => type).filter(Boolean))].sort();
    types.forEach((type) => filter.add(new Option(type, type)));
    filter.disabled = types.length === 0;
    render();
  } catch {
    summary.textContent = 'Rental equipment is temporarily unavailable. Refresh to try again.';
  }
}
