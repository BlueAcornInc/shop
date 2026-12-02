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
}
