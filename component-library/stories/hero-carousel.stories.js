import { decorateCarousel } from '../../blocks/carousel/carousel-view.js';
import '../../blocks/carousel/carousel.css';
import warehouseImage from '../../images/crown-warehouse-hero.jpg';

const storefront = 'https://crown.blueacornici.shop/';
const links = [
  { label: 'Shop Forklifts', href: '/forklifts' },
  { label: 'Build My Truck', href: '/build-my-truck' },
  { label: 'Rent a Forklift', href: '/rentals' },
];

function webUrl(value) {
  if (typeof value !== 'string' || !value.trim() || !URL.canParse(value, storefront)) return null;
  const url = new URL(value, storefront);
  return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
}

function slideRow({
  heading, body, imageUrl, imageAlt, buttons,
}, index) {
  const row = document.createElement('div');
  const media = document.createElement('div');
  const copy = document.createElement('div');
  const src = imageUrl ? webUrl(imageUrl) : warehouseImage;
  if (src) {
    const picture = document.createElement('picture');
    const img = document.createElement('img');
    img.src = src;
    img.alt = imageAlt || '';
    picture.append(img);
    media.append(picture);
  }
  const title = document.createElement(index === 0 ? 'h1' : 'h2');
  title.textContent = heading || '';
  const description = document.createElement('p');
  description.textContent = body || '';
  copy.append(title, description);
  const actions = document.createElement('p');
  if (Array.isArray(buttons)) {
    buttons.forEach((button) => {
      const href = webUrl(button?.href);
      if (!button?.label || !href) return;
      const link = document.createElement('a');
      link.href = href;
      link.textContent = button.label;
      actions.append(link);
    });
  }
  if (actions.childElementCount) copy.append(actions);
  row.append(media, copy);
  return row;
}

function render({
  additionalSlides, autoplay, intervalSeconds, ...firstSlide
}) {
  const block = document.createElement('div');
  block.className = 'carousel storefront-hero';
  const slides = [firstSlide];
  if (Array.isArray(additionalSlides)) {
    slides.push(...additionalSlides.filter((slide) => slide && typeof slide === 'object'));
  }
  slides.forEach((slide, i) => block.append(slideRow(slide, i)));
  const intervalMs = Math.max(1, Number(intervalSeconds) || 6.5) * 1000;
  decorateCarousel(block, {}, { autoplay, intervalMs });
  return block;
}

export default {
  title: 'Crown storefront/Hero banner carousel',
  render,
  parameters: { layout: 'fullscreen', controls: { expanded: true, disableSaveFromUI: true } },
  argTypes: {
    heading: { control: 'text', description: 'Headline on the opening slide.' },
    body: { control: 'text', description: 'Supporting copy on the opening slide.' },
    imageUrl: { control: 'text', description: 'Image URL. Leave blank to use the Crown warehouse banner.' },
    imageAlt: { control: 'text', description: 'Alternative text. Leave blank for decorative photography.' },
    buttons: { control: 'object', description: 'Opening slide links, in display order. Each has a label and href.' },
    additionalSlides: { control: 'object', description: 'Ordered slides with heading, body, imageUrl, imageAlt and buttons. Use [] for a single banner.' },
    autoplay: { control: 'boolean', description: 'Start rotating on load. Reduced-motion preference takes precedence.' },
    intervalSeconds: {
      control: {
        type: 'range', min: 1, max: 15, step: 0.5,
      },
      description: 'Seconds between automatic slide changes.',
    },
  },
};

export const Homepage = {
  args: {
    heading: 'Forklift shopping has never been easier.',
    body: 'Whether you want to buy, rent, or even build your own truck, we’ll help you raise the standards of your next project.',
    imageUrl: '',
    imageAlt: '',
    buttons: links,
    additionalSlides: [{
      heading: 'Build the truck that fits your work.',
      body: 'Choose the forks, power and protection that fit how your team moves pallets.',
      imageUrl: '',
      imageAlt: '',
      buttons: links,
    }],
    autoplay: true,
    intervalSeconds: 6.5,
  },
};
