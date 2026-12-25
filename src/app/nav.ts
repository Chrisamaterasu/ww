// Where the person is. Kept in browser history so Android's back gesture closes a sheet instead of the app.
export type View = 'home' | 'plans';
export interface Place { view: View; sheet?: string; p?: Record<string, string> }

export const place = (): Place => (history.state as Place | null)?.view ? history.state as Place : { view: 'home' };
let moved = () => {};
export function onMove(f: () => void): void { moved = f; addEventListener('popstate', f); }

export function openSheet(sheet: string, p: Record<string, string> = {}): void {
  const now = place(), next: Place = { view: now.view, sheet, p };
  if (now.sheet) history.replaceState(next, ''); else history.pushState(next, '');
  moved();
}
export function closeSheet(): void { if (place().sheet) history.back(); }
export function goTo(view: View): void {
  const now = place();
  if (now.view === view) { scrollTo({ top: 0 }); return; }
  if (view === 'home') history.back(); else { history.pushState({ view } satisfies Place, ''); moved(); }
}
export const startAtHome = () => history.replaceState({ view: 'home' } satisfies Place, '');
