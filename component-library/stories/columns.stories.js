import decorate from '../../blocks/columns/columns.js';
import '../../blocks/columns/columns.css';
import '../../styles/shop-components.css';

const shop = 'https://crown.blueacornici.shop/';
const wpImages = 'https://www.crown.com/content/dam/crown/images/forklift-series/';

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function webUrl(value) {
  if (!value?.trim() || !URL.canParse(value, shop)) return null;
  const url = new URL(value, shop);
  return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
}

function renderFeature({
  heading, body, ctaLabel, ctaHref, imageSrc, imageAlt,
}) {
  const main = element('main');
  main.style.cssText = 'font:16px/1.5 system-ui,sans-serif;--shop-accent:#ff9e1b;--shop-cta-ink:#211b15;';
  const block = element('div');
  block.className = 'columns shop-feature';
  const row = element('div');
  const copy = element('div');
  if (heading) copy.append(element('h1', heading));
  if (body) copy.append(element('p', body));
  const destination = webUrl(ctaHref);
  if (ctaLabel && destination) {
    const cta = element('a', ctaLabel);
    cta.href = destination;
    cta.className = 'button primary';
    const button = element('p');
    button.className = 'button-wrapper';
    button.append(cta);
    copy.append(button);
  }
  const media = element('div');
  const source = webUrl(imageSrc);
  if (source) {
    const picture = element('picture');
    const image = element('img');
    image.src = source;
    image.alt = imageAlt ?? '';
    picture.append(image);
    media.append(picture);
  }
  row.append(copy, media);
  block.append(row);
  main.append(block);
  decorate(block);
  return main;
}

export default {
  title: 'Crown storefront/Columns feature',
  render: renderFeature,
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true, disableSaveFromUI: true },
  },
  argTypes: {
    heading: { control: 'text', description: 'Heading in the content cell.' },
    body: { control: 'text', description: 'Body text in the content cell.' },
    ctaLabel: { control: 'text', description: 'Display text of the bold link in the content cell.' },
    ctaHref: { control: 'text', description: 'Destination of the bold link. Relative URLs resolve on Crown Shop.' },
    imageSrc: { control: 'text', description: 'Image in the media cell.' },
    imageAlt: { control: 'text', description: 'Alternative text for the image in the media cell.' },
  },
};

export const Parts = {
  args: {
    heading: 'Find parts for your pallet truck',
    body: 'Start with your truck model and check the product details before you order.',
    ctaLabel: 'Search the WP 3200 catalog',
    ctaHref: '/search?q=WP%203200',
    imageSrc: `${wpImages}model-types/wp-model-type.jpg`,
    imageAlt: 'Crown WP Series electric pallet truck',
  },
};

export const Equipment = {
  args: {
    heading: 'Configure a truck for your operation',
    body: 'Choose the forks, power and protection that fit how your team moves pallets.',
    ctaLabel: 'Open Build My Truck',
    ctaHref: '/build-my-truck',
    imageSrc: `${wpImages}features/wp-series-handle-with-ease.jpg`,
    imageAlt: 'Operator moving a pallet with a Crown WP Series truck',
  },
};
