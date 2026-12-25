// The made-up-data demo swaps this file for its own. In the real app there is nothing here.
import type { Safe } from './html.ts';
export const demo: { pairing(): Safe | null; settings(): Safe | null; badge(): Safe | null; actions: Record<string, (v: string, el: HTMLElement) => unknown> } =
  { pairing: () => null, settings: () => null, badge: () => null, actions: {} };
