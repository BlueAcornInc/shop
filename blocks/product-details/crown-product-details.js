function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function factsList(rows) {
  const list = element('dl');
  list.className = 'crown-product-facts';
  rows.forEach(([label, value]) => {
    const item = element('div');
    item.append(element('dt', label), element('dd', value));
    list.append(item);
  });
  return list;
}

function mediaLink(text, url) {
  const link = element('a', text);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

export default function createCrownProductDetails(source, name) {
  const { overview, features, specifications, options, photos, resources } = source;
  const sections = [];
  if (overview || features?.length) {
    const content = element('div');
    if (overview) content.append(element('p', overview));
    if (features?.length) {
      const list = element('ul');
      features.forEach((feature) => list.append(element('li', feature)));
      content.append(list);
    }
    sections.push(['Overview', content]);
  }
  if (specifications?.length) sections.push(['Specifications', factsList(specifications)]);
  if (options?.length) {
    sections.push(['Source configurations', factsList(options)]);
  }
  if (photos?.length || resources?.length) {
    const content = element('div');
    const gallery = element('div');
    gallery.className = 'crown-product-media';
    photos?.filter((url) => url.startsWith('https://crown.scene7.com/')).forEach((url, index) => {
      const original = new URL(url);
      const image = element('img');
      image.alt = `${name}, view ${index + 1}`;
      image.loading = 'lazy';
      image.width = 320;
      image.height = 240;
      original.searchParams.set('wid', '640');
      image.src = original.href;
      const link = mediaLink('', url);
      link.append(image);
      gallery.append(link);
    });
    content.append(gallery);
    const links = element('ul');
    resources?.forEach(([label, url]) => {
      if (!/^https:\/\/(www|shop|assets)\.crown\.com\//.test(url)) return;
      const item = element('li');
      item.append(mediaLink(label, url));
      links.append(item);
    });
    if (links.children.length) content.append(links);
    sections.push(['Photos & resources', content]);
  }
  if (!sections.length) return null;

  const details = element('section');
  details.className = 'crown-product-details';
  details.append(element('h2', 'Product information'));
  const tabs = element('div');
  tabs.className = 'crown-product-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Product information');
  details.append(tabs);

  const selectTab = (selected) => {
    Array.from(tabs.children).forEach((tab, index) => {
      const active = index === selected;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', active);
      sections[index][1].hidden = !active;
    });
  };
  sections.forEach(([label, panel], index) => {
    const tab = element('button', label);
    tab.type = 'button';
    tab.id = `crown-product-tab-${index}`;
    tab.setAttribute('role', 'tab');
    panel.id = `crown-product-panel-${index}`;
    tab.setAttribute('aria-controls', panel.id);
    tab.addEventListener('click', () => selectTab(index));
    tabs.append(tab);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    details.append(panel);
  });
  tabs.addEventListener('keydown', (event) => {
    const selected = Array.from(tabs.children).indexOf(event.target);
    const next = {
      ArrowLeft: (selected + sections.length - 1) % sections.length,
      ArrowRight: (selected + 1) % sections.length,
      Home: 0,
      End: sections.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(next);
    tabs.children[next].focus();
  });
  selectTab(0);
  return details;
}
