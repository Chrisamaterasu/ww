// Shows a tap's result straight away, while the back end is still saving it. The real answer replaces this.
import type { Request, Snapshot } from '../core/types.ts';

export function guess(s: Snapshot, r: Request): Snapshot | null {
  const t = structuredClone(s), me = s.me;
  switch (r.action) {
    case 'feeling': t.feelings[me] = r.feeling && Object.values(r.feeling).some(v => (Array.isArray(v) ? v.length : v)) ? r.feeling : null; return t;
    case 'battery': {
      const b = t.battery[me];
      if (r.word) t.battery[me] = { word: r.word, percent: 0, guess: false }; else if (b) b.guess = true;
      return t;
    }
    case 'prefs': Object.assign(t.prefs, r.prefs); if (r.prefs.battery === 'hidden') t.battery[me] = null; return t;
    case 'keen': if (!t.keen.match) t.keen.mine = r.keen; return t;
    case 'level': {
      const d = t.days[me][r.date]; if (!d) return null;
      if (r.level) Object.assign(d, { level: r.level, set: true }); else delete d.set;
      return t;
    }
    case 'levels': for (const [date, level] of Object.entries(r.levels)) { const d = t.days[me][date]; if (!d) continue; if (level) Object.assign(d, { level, set: true }); else delete d.set; }
      if (r.why) t.why = { ...(t.why ?? { a: {}, b: {} }), [me]: { ...t.why?.[me], ...r.why } }; return t;
    case 'fun': { // a new picture only shows once it is up
      const f = r.fun, [picture, ...more] = f?.pictures ?? []; if (f?.upload || f?.pictures?.some(x => x.startsWith('data:'))) return null;
      t.fun[me] = f ? { ...(f.phrase && { phrase: f.phrase }), ...(picture ? { picture, ...(more.length && { more }) } : f.sticker && { sticker: f.sticker }) } : null; return t;
    }
    case 'week': { const mine = { ...t.weeks?.[me] }; if (r.says) mine[r.monday] = r.says; else delete mine[r.monday]; t.weeks = { ...(t.weeks ?? { a: {}, b: {} }), [me]: mine }; return t; }
    case 'hide': for (const e of [...t.entries, ...t.later]) if (e.id.split('@')[0] === r.entryId.split('@')[0]) { if (r.hidden) e.hidden = true; else delete e.hidden; } return t;
    case 'calendar-stop': t.sharing = false; for (const k of ['entries', 'later'] as const) t[k] = t[k].filter(e => !(e.outside && e.owner === me)); return t;
    case 'keep': for (const p of t.pictures) if (p.id === r.pictureId) p.keep = r.keep; return t;
    case 'scene-words': for (const p of t.scenes.photos) if (p.id === r.pictureId) { p.words = r.words.trim() || undefined; p.means = r.means.trim() || undefined; } return t;
    case 'scene-when': for (const p of t.scenes.photos) if (p.id === r.pictureId) p.when = r.when; return t;
    case 'scene-show': t.scenes.off = [...t.scenes.off.filter(x => x !== r.scene), ...(r.on ? [] : [r.scene])]; return t;
    default: return null;
  }
}

/** Two waiting taps on the same thing only need the later one sent. */
export function slot(r: Request): string | null {
  switch (r.action) {
    case 'feeling': case 'battery': case 'keen': return r.action;
    case 'level': return `level ${r.date}`;
    case 'week': return `week ${r.monday}`;
    // One day's fillers, tapped one after another.
    case 'levels': { const d = Object.keys(r.why ?? {}); return !Object.keys(r.levels).length && d.length === 1 ? `why ${d[0]}` : null; }
    case 'hide': return `hide ${r.entryId}`;
    case 'keep': return `keep ${r.pictureId}`;
    case 'scene-words': return `words ${r.pictureId}`;
    case 'scene-when': return `when ${r.pictureId}`;
    case 'scene-show': return `show ${r.scene}`;
    default: return null;
  }
}
