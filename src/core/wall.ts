// Reads the clock on a Melbourne wall. On its own so the back end can swap in Google's own version.
const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Australia/Melbourne', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});
export function melbourne(ms: number): { date: string; time: string } {
  const p: Record<string, string> = {};
  for (const x of parts.formatToParts(ms)) p[x.type] = x.value;
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
