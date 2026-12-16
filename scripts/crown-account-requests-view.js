function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(label, href) {
  const node = element('a', label);
  node.href = href;
  return node;
}

function statusFor(value) {
  const name = String(value || '').toLowerCase().replaceAll('_', ' ');
  return name ? name[0].toUpperCase() + name.slice(1) : 'Status unavailable';
}

function dateLabel(value) {
  if (!value) return '';
  const date = new Date(value.replace(' ', 'T'));
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium', timeZone: 'UTC',
  }).format(date);
}

function requestItem(record) {
  const { payload } = record;
  const rental = payload.type === 'rental-quote';
  const title = payload.lines
    ? payload.lines.map(({ sku, quantity }) => `${sku} × ${quantity}`).join(', ')
    : `${payload.sku} × ${payload.quantity}`;
  const details = [
    payload.postalCode && `ZIP ${payload.postalCode}`,
    payload.sourceCode && `Location ${payload.sourceCode}`,
    rental && `${dateLabel(payload.startDate)} to ${dateLabel(payload.endDate)}`,
    rental && payload.addOns?.length > 0 && `Add-ons: ${payload.addOns.join(', ')}`,
    `Submitted ${dateLabel(record.receivedAt)}`,
  ].filter(Boolean);
  return {
    title, status: 'Request received', details: details.join(' · '), reference: record.reference,
  };
}

const partsItem = ({ name, status, updated_at: updatedAt }) => ({
  title: name, status: statusFor(status), details: updatedAt && `Updated ${dateLabel(updatedAt)}`,
});

function renderItems(container, items, empty) {
  if (typeof items === 'string') {
    const messages = {
      loading: 'Loading…',
      unavailable: 'Request history is available on Crown’s account preview.',
      error: 'Couldn’t load this history. Refresh the page to try again.',
    };
    const message = element('p', messages[items]);
    if (items === 'unavailable') {
      const page = window.location.pathname.endsWith('/rentals') ? 'rentals' : 'quotes';
      const preview = 'https://crown-b2b-demo--scg-crown--blueacorninc.aem.page';
      message.append(' ', link('Open account preview', `${preview}/customer/${page}`));
    }
    message.setAttribute('role', 'status');
    container.append(message);
    return;
  }
  if (!items.length) {
    container.append(element('p', empty));
    return;
  }

  const list = element('ul', '', 'request-list');
  items.forEach(({
    title, status, details, reference,
  }) => {
    const item = element('li');
    const summary = element('div', '', 'request-summary');
    summary.append(element('strong', title), element('span', status, 'request-status'));
    item.append(summary);
    if (details) item.append(element('p', details));
    if (reference) item.append(element('code', reference));
    list.append(item);
  });
  container.append(list);
}

function lane(title, caption, action, url, items, empty) {
  const section = element('section', '', 'request-lane');
  const header = element('div', '', 'request-lane-heading');
  const description = element('div');
  description.append(element('h2', title));
  if (caption) description.append(element('p', caption));
  header.append(description, link(action, url));
  section.append(header);
  renderItems(section, items, empty);
  return section;
}

function pagination({ current_page: page, total_pages: pages }, changePage) {
  const controls = element('div', '', 'request-pages');
  const previous = element('button', 'Previous');
  previous.disabled = page <= 1;
  previous.addEventListener('click', () => changePage(page - 1));
  const next = element('button', 'Next');
  next.disabled = page >= pages;
  next.addEventListener('click', () => changePage(page + 1));
  controls.append(previous, element('span', `Page ${page} of ${pages}`), next);
  return controls;
}

function historyItems(history, rentals, limit) {
  if (!Array.isArray(history)) return history;
  return history.filter(({ payload }) => (payload.type === 'rental-quote') === rentals).slice(0, limit).map(requestItem);
}

export function renderRequests(block, {
  view, signedIn, history, parts, links, changePage,
}) {
  block.replaceChildren();
  if (!signedIn) {
    const message = element('p', 'Sign in to view your requests. ');
    message.append(link('Sign in', links['/customer/login']));
    block.append(message);
    return;
  }

  if (view === 'overview') {
    block.append(
      lane(
        'Recent equipment quotes',
        '',
        'View all quotes',
        links['/customer/quotes'],
        historyItems(history, false, 3),
        'You have no equipment inquiries.',
      ),
      lane(
        'Recent rental requests',
        '',
        'View all rentals',
        links['/customer/rentals'],
        historyItems(history, true, 3),
        'You have no rental requests.',
      ),
    );
    return;
  }

  if (view === 'rentals') {
    block.append(lane(
      'Rental requests',
      'Review the equipment, location and dates you requested. Crown confirms availability and booking separately.',
      'Find a rental',
      links['/rentals'],
      historyItems(history, true),
      'You have no rental requests.',
    ));
    return;
  }

  const partsLane = lane(
    'Parts quotes',
    'Review Adobe Commerce quotes for parts in your company account.',
    'Open cart',
    links['/cart'],
    parts?.items ? parts.items.map(partsItem) : parts,
    'You have no parts quotes.',
  );
  if (parts?.page?.total_pages > 1) partsLane.append(pagination(parts.page, changePage));
  block.append(partsLane, lane(
    'Equipment inquiries',
    'Review requests for forklifts and custom configurations.',
    'Build a forklift',
    links['/build-my-truck'],
    historyItems(history, false),
    'You have no equipment inquiries.',
  ));
}
