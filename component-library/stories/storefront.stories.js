import buildTruck from '../../blocks/build-my-truck/build-my-truck.js';
import '../../blocks/build-my-truck/build-my-truck.css';

export default { title: 'Crown storefront', parameters: { layout: 'fullscreen' } };

export function BuildMyTruck() {
  const block = document.createElement('div');
  block.className = 'build-my-truck';
  block.style.cssText = 'max-width:1180px;margin:auto;padding:24px;font:16px/1.5 Arial,sans-serif;';
  buildTruck(block);
  return block;
}

function livePage(path, title, fragment) {
  const frame = document.createElement('iframe');
  frame.title = title;
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  frame.src = new URL(path, local ? 'http://localhost:4175' : window.location.origin);
  frame.style.cssText = 'width:100%;height:100vh;border:0;display:block;';
  // On EDS these are the storefront's own decorated blocks, including Commerce data.
  if (fragment && !local) {
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      if (!doc) return;
      ['header', 'main', 'footer'].forEach((name) => {
        if (name !== fragment) doc.querySelector(`body > ${name}`)?.style.setProperty('display', 'none');
      });
      if (fragment === 'footer') doc.querySelector('footer')?.scrollIntoView();
    });
  }
  return frame;
}

export const HeaderNavigation = () => livePage('/', 'Crown navigation', 'header');
export const ResourceFooter = () => livePage('/', 'Storefront resources', 'footer');
export const EquipmentFeature = () => livePage('/', 'Equipment feature');
export const ProductConfiguration = () => livePage('/products/crown-poc-wp-3200-electric-pallet-jack/CROWN-POC-WP3200', 'Equipment configuration');
export const CatalogSearch = () => livePage('/search?q=WP%203200', 'Catalog search');
export const ShoppingCart = () => livePage('/cart', 'Shopping cart');
