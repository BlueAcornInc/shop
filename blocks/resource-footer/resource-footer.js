import { getCrownProductSource } from '../../scripts/crown-forklift.js';
import { appendCrownPageVersions, appendPageLink } from '../../scripts/crown-page-links.js';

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

async function appendPageLinks(resources) {
  const workspace = resources.querySelector('a[href*="da.live/canvas"][href*="/blueacorninc/scg-crown/"]');
  if (!workspace) return;
  const page = new URL(window.location.href);
  const path = page.pathname.replace(/\/$/, '') || '/';
  const pageLinks = document.createElement('div');
  pageLinks.className = 'resource-footer-page-links';
  pageLinks.setAttribute('role', 'group');
  pageLinks.setAttribute('aria-label', 'Page versions');

  appendCrownPageVersions(pageLinks);

  const productSku = path.match(/^\/products\/[^/]+\/([\w-]+)$/)?.[1];
  const authoredPath = path === '/' ? '/index' : path;
  const editPath = productSku ? '/products/default' : authoredPath;
  if (productSku || path === '/' || authored.has(path)) {
    const edit = new URL(workspace.href);
    edit.hash = `/blueacorninc/scg-crown${editPath}`;
    appendPageLink(pageLinks, productSku ? 'Edit PDP template' : 'Edit page in DA', edit.href, 'DA');
  }
  resources.firstElementChild?.append(pageLinks);

  const original = Object.hasOwn(originals, path)
    ? originals[path] : (await getCrownProductSource(productSku))?.url;
  if (original) appendPageLink(pageLinks, 'Original Crown page', original, '↗');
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
