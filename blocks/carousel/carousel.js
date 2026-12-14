import { fetchPlaceholders } from '../../scripts/commerce.js';
import { decorateCarousel } from './carousel-view.js';

export { showSlide } from './carousel-view.js';

export default async function decorate(block) {
  decorateCarousel(block, await fetchPlaceholders());
}
