// Builds page text. Everything put into a template is escaped unless it came from another template.
export class Safe { readonly text: string; constructor(text: string) { this.text = text; } }
type Value = Safe | string | number | false | null | undefined | Value[];

const escape = (s: string) => s.replace(/[&<>"'`]/g, c => `&#${c.charCodeAt(0)};`);
const show = (v: Value): string =>
  Array.isArray(v) ? v.map(show).join('') : v instanceof Safe ? v.text : v === false || v == null ? '' : escape(String(v));

export const html = (s: TemplateStringsArray, ...v: Value[]) => new Safe(s.reduce((out, x, i) => out + show(v[i - 1]) + x));

/** Replaces what is on screen while keeping focus and scroll positions where they were. */
export function paint(root: Element, content: Safe): void {
  const a = document.activeElement as HTMLElement | null;
  const focus = a && root.contains(a)
    ? a.id ? `#${CSS.escape(a.id)}` : a.dataset.do ? `[data-do="${a.dataset.do}"]${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '' : '';
  const scrolls = [...root.querySelectorAll<HTMLElement>('[data-scroll]')].map(e => [e.dataset.scroll!, e.scrollLeft, e.scrollTop] as const);
  root.innerHTML = content.text;
  for (const [name, x, y] of scrolls) root.querySelector(`[data-scroll="${name}"]`)?.scrollTo({ left: x, top: y, behavior: 'instant' });
  if (focus) root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}
