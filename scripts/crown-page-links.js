export function appendPageLink(container, label, href, text = label) {
  const link = document.createElement('a');
  link.textContent = text;
  link.setAttribute('aria-label', label);
  link.title = label;
  link.href = href;
  if (link.host === window.location.host && link.pathname === window.location.pathname) {
    link.setAttribute('aria-current', 'page');
  }
  container.append(link);
  return link;
}

export function appendCrownPageVersions(container) {
  const destinations = [
    ['Shop', 'crown.blueacornici.shop', 'Shop'],
    ['AEM Live', 'crown--scg-crown--blueacorninc.aem.live', 'Live'],
    ['AEM Preview', 'crown--scg-crown--blueacorninc.aem.page', 'Preview'],
  ];
  destinations.forEach(([label, host, text]) => {
    const version = new URL(`https://${host}`);
    const currentHref = () => {
      const { pathname, search, hash } = window.location;
      version.pathname = pathname;
      version.search = search;
      version.hash = hash;
      return version.href;
    };
    const link = appendPageLink(container, label, currentHref(), text);
    // Catalog filters can change the URL after the footer renders.
    const update = () => { link.href = currentHref(); };
    ['pointerdown', 'click', 'contextmenu'].forEach((event) => link.addEventListener(event, update));
  });
}
