import { getCrownProductSource } from '../../scripts/crown-forklift.js';

const CROWN_CATALOG = 'https://shop.crown.com/crown/en/Forklifts/c/forklifts';
const originals = {
  '/forklifts': CROWN_CATALOG,
  '/forklifts/rentals': `${CROWN_CATALOG}?q=%3Arelevance%3AallCategories%3Aforklift-rentals`,
  '/forklifts/reconditioned': `${CROWN_CATALOG}?q=%3Arelevance%3AallCategories%3Areconditioned-forklifts`,
  '/forklifts/ic': `${CROWN_CATALOG}?q=%3Arelevance%3AallCategories%3Aic_forklifts`,
  '/build-my-truck': 'https://www.crown.com/en-us/build-my-truck.html',
};
const authored = new Set([
  '/forklifts', '/forklifts/new', '/forklifts/rentals', '/forklifts/reconditioned',
  '/forklifts/ic', '/forklifts/new-arrivals', '/build-my-truck', '/search',
]);

function appendLink(nav, label, href, badge) {
  const link = document.createElement('a');
  link.textContent = badge;
  link.setAttribute('aria-label', label);
  link.title = label;
  link.href = href;
  if (link.host === window.location.host && link.pathname === window.location.pathname) {
    link.setAttribute('aria-current', 'page');
  }
  nav.append(link);
}

async function appendPageLinks(resources) {
  const workspace = resources.querySelector('a[href*="da.live/canvas"][href*="/blueacorninc/scg-crown/"]');
  if (!workspace) return;
  const page = new URL(window.location.href);
  const path = page.pathname.replace(/\/$/, '') || '/';
  const pageLinks = document.createElement('div');
  pageLinks.className = 'resource-footer-page-links';
  pageLinks.setAttribute('role', 'group');
  pageLinks.setAttribute('aria-label', 'Page versions');

  const destinations = [
    ['Shop', 'crown.blueacornici.shop', 'Shop'],
    ['AEM Live', 'crown--scg-crown--blueacorninc.aem.live', 'Live'],
    ['AEM Preview', 'crown--scg-crown--blueacorninc.aem.page', 'Preview'],
  ];
  destinations.forEach(([label, host, badge]) => {
    const version = new URL(`https://${host}`);
    version.pathname = page.pathname;
    version.search = page.search;
    version.hash = page.hash;
    appendLink(pageLinks, label, version.href, badge);
  });

  const productSku = path.match(/^\/products\/[^/]+\/([\w-]+)$/)?.[1];
  const authoredPath = path === '/' ? '/index' : path;
  const editPath = productSku ? '/products/default' : authoredPath;
  if (productSku || path === '/' || authored.has(path)) {
    const edit = new URL(workspace.href);
    edit.hash = `/blueacorninc/scg-crown${editPath}`;
    appendLink(pageLinks, productSku ? 'Edit PDP template' : 'Edit page in DA', edit.href, 'DA');
  }
  resources.firstElementChild?.append(pageLinks);

  const original = Object.hasOwn(originals, path)
    ? originals[path] : (await getCrownProductSource(productSku))?.url;
  if (original) appendLink(pageLinks, 'Original Crown page', original, '↗');
}

/** Authors supply a partner logo followed by one heading and link list per column. */
export default function decorate(block) {
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Storefront resources');
  [...block.children].forEach((row) => {
    const cell = row.firstElementChild;
    if (!cell) return;
    const column = document.createElement('div');
    column.append(...cell.childNodes);
    nav.append(column);
  });
  // An authored link preserves the path to the image on the EDS code branch.
  const logo = nav.firstElementChild?.querySelector('a[href$=".png"], a[href$=".svg"]');
  if (logo) {
    const image = document.createElement('img');
    image.src = logo.href;
    image.alt = logo.textContent.trim();
    image.width = 170;
    image.height = 43;
    logo.replaceWith(image);
  }
  block.replaceChildren(nav);
  appendPageLinks(nav);
}
