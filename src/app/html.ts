// Builds page text. Everything put into a template is escaped unless it came from another template.
export class Safe { readonly text: string; constructor(text: string) { this.text = text; } }
type Value = Safe | string | number | false | null | undefined | Value[];

const escape = (s: string) => s.replace(/[&<>"'`]/g, c => `&#${c.charCodeAt(0)};`);
const show = (v: Value): string =>
  Array.isArray(v) ? v.map(show).join('') : v instanceof Safe ? v.text : v === false || v == null ? '' : escape(String(v));

export const html = (s: TemplateStringsArray, ...v: Value[]) => new Safe(s.reduce((out, x, i) => out + show(v[i - 1]) + x));

/** What a piece of the page is, so that a redraw can tell it from its neighbours. */
function mark(n: Node): string {
  if (!(n instanceof Element)) return `${n.nodeType}`;
  const get = (k: string) => n.getAttribute(k) ?? '', box = n.matches('label') ? n.querySelector('input, textarea') : n;
  return [n.nodeName, n.id, box?.getAttribute('name') ?? box?.getAttribute('data-file') ?? '', get('data-do'), n.getAttribute('role') === 'switch' ? '' : get('data-v'), get('data-picture'), get('class').split(' ')[0]].join(' ');
}
/** Things put on the page by other code, such as a photo once it has loaded, are left where they are. */
const next = (n: ChildNode | null): ChildNode | null => { while (n instanceof HTMLElement && n.dataset.kept !== undefined) n = n.nextSibling; return n; };
const KEEP = ['aria-busy', 'data-ink'], BOX = 'input:not([type=file]), textarea';

function fit(old: Node, now: Node): void {
  if (!(old instanceof Element) || !(now instanceof Element)) { if (old.nodeValue !== now.nodeValue) old.nodeValue = now.nodeValue; return; }
  for (const { name } of [...old.attributes]) if (!now.hasAttribute(name) && !KEEP.includes(name)) old.removeAttribute(name);
  for (const { name, value } of now.attributes) if (old.getAttribute(name) !== value) old.setAttribute(name, value);
  if (!old.matches(BOX)) { fill(old, now); return; }
  // Text being typed is only touched if a tap changed it. A date or time still being chosen is never touched, or the phone would close its wheel.
  const box = old as HTMLInputElement, value = now.getAttribute('value') ?? now.textContent!;
  if (box.value !== value && !(box === document.activeElement && /^(date|time)$/.test(box.type))) box.value = value;
}
function fill(old: Element, now: Element): void {
  let at = next(old.firstChild);
  for (const want of [...now.childNodes]) {
    const name = mark(want), held = document.activeElement;
    let same = at;
    // Looks further along for it, but never past whatever is being typed in.
    while (same && mark(same) !== name) same = !(want instanceof Element) || same.contains(held) ? null : next(same.nextSibling);
    if (!same) { old.insertBefore(want, at); continue; }
    while (at !== same) { const gone = at!; at = next(gone.nextSibling); gone.remove(); }
    fit(same, want); at = next(same.nextSibling);
  }
  while (at) { const gone = at; at = next(gone.nextSibling); gone.remove(); }
}

/** Shows this on the screen. While it is the same screen, only what differs is changed, so typing, scrolling and focus carry on. */
export function paint(root: HTMLElement, content: Safe, screen: string): void {
  if (root.dataset.screen !== screen) { root.dataset.screen = screen; root.innerHTML = content.text; return; }
  const a = document.activeElement as HTMLElement | null, find = a && root.contains(a) && a.dataset.do ? `[data-do="${a.dataset.do}"]${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '';
  const page = document.createElement('template'); page.innerHTML = content.text;
  fill(root, page.content as unknown as Element);
  if (find && document.activeElement !== a) root.querySelector<HTMLElement>(find)?.focus({ preventScroll: true });
}
