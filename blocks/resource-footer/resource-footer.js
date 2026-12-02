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
  block.replaceChildren(nav);
}
