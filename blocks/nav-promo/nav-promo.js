/** Row one identifies the menu. Row two contains the image, copy and action. */
export default function decorate(block) {
  const [target, content] = block.children;
  const menu = target?.querySelector('a');
  const cell = content?.firstElementChild;
  if (!menu || !cell) return;

  block.dataset.menuPath = menu.pathname;
  cell.querySelector('p:last-child > a')?.classList.add('nav-promo-action');
  block.replaceChildren(...cell.childNodes);
}
