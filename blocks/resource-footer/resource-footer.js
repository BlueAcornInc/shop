/** Authors supply a partner logo followed by one heading and link list per column. */
export default function decorate(block) {
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Storefront resources');
  for (const row of [...block.children]) {
    const cell = row.firstElementChild;
    if (!cell) continue;
    const column = document.createElement('div');
    column.append(...cell.childNodes);
    nav.append(column);
  }
  block.replaceChildren(nav);
}
