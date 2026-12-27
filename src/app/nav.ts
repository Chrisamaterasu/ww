// Where the person is. Kept in browser history so Android's back gesture closes a sheet instead of the app.
export type View = 'home' | 'plans';
/** n: a number of its own for every panel that is opened. */
export interface Place { view: View; sheet?: string; p?: Record<string, string>; n?: number }

export const place = (): Place => (history.state as Place | null)?.view ? history.state as Place : { view: 'home' };
let moved = () => {}, leaving = 0;
export function onMove(f: () => void): void { moved = f; addEventListener('popstate', () => { leaving = 0; f(); }); }
/** Going back takes a moment. A second tap in that moment must not go back twice, which would leave the app. */
function back(): void { if (Date.now() - leaving < 1000) return; leaving = Date.now(); history.back(); }

export function openSheet(sheet: string, p: Record<string, string> = {}): void {
  const now = place(), next: Place = { view: now.view, sheet, p, n: Date.now() + Math.random() };
  if (now.sheet) history.replaceState(next, ''); else history.pushState(next, '');
  moved();
}
export function closeSheet(): void { if (place().sheet) back(); }
/** For when something has been saved: closes the panel that is open now, unless it was closed, or another opened, while it was on its way. */
export function closer(): () => void { const { n } = place(); return () => { if (place().n === n) closeSheet(); }; }
export function goTo(view: View): void {
  const now = place();
  if (now.view === view) { scrollTo({ top: 0 }); return; }
  if (view === 'home') back(); else { history.pushState({ view } satisfies Place, ''); moved(); scrollTo({ top: 0 }); }
}
/** From a panel straight to a screen. Going back from there leads home, not to the panel. */
export function leaveFor(view: View): void {
  if (place().view === view) { closeSheet(); return; }
  history.replaceState({ view } satisfies Place, ''); moved(); scrollTo({ top: 0 });
}
export const startAtHome = () => history.replaceState({ view: 'home' } satisfies Place, '');
