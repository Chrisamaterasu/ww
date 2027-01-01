// The shared vocabulary of the app: what an entry is, and what the phone and back end say to each other.
export type PersonId = 'a' | 'b';
export type Owner = PersonId | 'both';
export type EntryType =
  | 'weekend-oncall' | 'ward' | 'work' | 'weekend-work' | 'oncall' | 'clinic'
  | 'appointment' | 'exercise' | 'social' | 'driving' | 'kids' | 'gaming' | 'club' | 'other'
  | 'recharge' | 'leave' | 'away'
  /** A birthday or a public holiday: worth knowing, but nothing to be busy with. */
  | 'day';
export type Level = 'free' | 'light' | 'steady' | 'busy' | 'flat';
export type DayKind = 'normal' | 'leave' | 'away';

/** Dates are Melbourne calendar days ("2026-12-26"); times are Melbourne clock times ("18:30"). */
export interface Entry {
  id: string;
  type: EntryType;
  owner: Owner;
  title?: string;
  site?: string;
  allDay: boolean;
  startDate: string;
  endDate: string;
  start?: string;
  /** Missing means the finish time is not known. It is never filled in. */
  end?: string;
  note?: string;
  forward?: boolean;
  repeats?: boolean;
  /** Came straight from the calendar with no owner set. */
  untagged?: boolean;
  /** Read-only, from someone's own calendar. */
  outside?: boolean;
  /** Only ever sent to the person who hid it. */
  hidden?: boolean;
  /** Details were withheld by its owner. */
  brief?: boolean;
  /** The other person's words in the reader's language. The original stays in title and note, so changing a plan can't lose it. */
  translated?: { title?: string; note?: string };
}

export type EntryDraft = Pick<Entry,
  'type' | 'owner' | 'title' | 'allDay' | 'startDate' | 'endDate' | 'start' | 'end' | 'note' | 'forward' | 'repeats'>;

/** Which weeks of a repeating plan a change is for. */
export type Scope = 'one' | 'later' | 'all';

export interface DayLevel { level: Level; kind: DayKind; set?: boolean }

export type How = 'great' | 'good' | 'okay' | 'tough';
export type Need = 'space' | 'quiet' | 'company' | 'chat' | 'hug' | 'sleep' | 'food' | 'air';
/** The couple's own names for what someone needs. Kept in the back end, never in this code. */
export type OwnWords = Partial<Record<Need, string>>;
/** vibe: a playful line for it, from the list or in their own words. */
/** sticker: any other picture, in place of the four usual ones. */
export interface Feeling { how?: How; sticker?: string; vibe?: string; needs?: Need[]; imOkay?: boolean; recharge?: string[] }
/** One person's own lists to pick from: moods, what fills a day, and whole weeks. Only ever sent to that person. */
export interface Say { vibes: string[]; why: string[]; weeks: string[] }
export type LevelNames = Partial<Record<Level, string>>;

export type BatteryWord = 'charged' | 'good' | 'average' | 'tired' | 'very-tired';
export type BatteryMode = 'auto' | 'manual' | 'hidden';
export interface BatteryView { word: BatteryWord; percent: number; guess: boolean }

/** more: any pictures after the first. */
export interface FunView { sticker?: string; phrase?: string; picture?: string; more?: string[] }
/** pictures: in order, each a new one or the id of one that is already up or kept. "upload" and "again" are how a page from before 2 Jan 2027 sends its one. */
export interface FunDraft { sticker?: string; phrase?: string; pictures?: string[]; upload?: string; again?: string }
/** What one of them showed on a day that is over. Never whether they were keen, and never a guess. */
export interface DayNote { feeling?: Feeling; battery?: BatteryWord; fun?: FunView; why?: string[] }
export interface PastDay { date: string; a?: DayNote; b?: DayNote }
export interface PictureInfo { id: string; owner: PersonId; date: string; keep: boolean }
/** The pictures behind the countdown. Shared: either person can add, switch off or change when one shows. */
export type Light = 'dawn' | 'day' | 'dusk' | 'night';
export type When = 'day' | 'night' | 'any';
/** ink: whether dark or light words read best on it. ground and sky: colours taken from the photo itself. solo: picture already shows the couple, so WW hides the overlay characters. words: a line that goes with it, and what that means in English. */
/** What a look is called here, when that differs from its own name. From the back end, so that private names stay private. */
export interface LookName { name: string; about?: string }
export interface ScenePhoto { id: string; owner: PersonId; when: When; ink: 'dark' | 'light'; ground: string; sky: string; set?: PictureSet; solo?: true; words?: string; means?: string; live?: Living }
/** What has been said by hand about a picture that moves, where working it out on the phone would get it wrong. Places are hundredths of its width and height.
 * a and b: where each of the two of them is. air: what floats in it. party: its sky is for fireworks. still: parts that never move, or ground that there isn't any of, when it is all clouds.
 * wet: a line around its water, corner by corner. fall: the corners of a box around a waterfall. moon: where the moon is. low: how far down the sky goes. */
export interface Living { a?: Place; b?: Place; air?: Air; party?: true; still?: Still[]; wet?: Place[]; fall?: [...Place, ...Place]; moon?: Place; low?: number; /** What to keep in sight when the sides are trimmed, in hundredths across. */ see?: number }
export type Place = [x: number, y: number];
export const AIRS = ['fireflies', 'lanterns', 'petals', 'glints', 'dusk', 'sparkles', 'starlight', 'snow', 'butterflies', 'indoors', 'bubbles'] as const, STILLS = ['sky', 'water', 'lights', 'ground'] as const;
export type Air = (typeof AIRS)[number];
export type Still = (typeof STILLS)[number];
/** A picture that belongs to one look and one time of day, where it takes the place of the drawn ones. */
export interface PictureSet { look: string; light: Light }
export interface Scenes { off: string[]; photos: ScenePhoto[] }
/** The language someone reads plans in. */
export type Reads = 'asis' | 'en' | 'zh';
/** How the two of them are drawn, and the hair and clothes of the one on the right. */
export type Couple = 'standing' | 'round' | 'letters' | 'toys';
export type Hair = 'tied' | 'short';
export type Wears = 'mixed' | 'green' | 'pink' | 'blue' | 'purple' | 'sunny';
export interface Prefs { battery: BatteryMode; briefAppointments: boolean; reads: Reads; couple: Couple; hair: Hair; wears: Wears }

/** A kind of day that keeps changing, which one person adds by tapping the days. Its name comes from the back end. */
/** ahead: the days of it that are too far off for the list of entries. */
export interface Quick { type: EntryType; title: string; ahead?: string[] }
export interface PersonInfo { name: string; workKinds?: EntryType[]; order?: EntryType[]; quick?: Quick; levels?: LevelNames }

/** A plan read from someone's own calendar by their own phone. No title unless they chose to share titles. */
export interface OwnPlan { id: string; type: EntryType; title?: string; allDay: boolean; startDate: string; endDate: string; start?: string; end?: string }

/** A few words, and perhaps a photo, that one person writes for the other to find when they first open the app. */
export interface Opening { note?: string; picture?: string }

export interface Snapshot {
  v: 5;
  me: PersonId;
  today: string;
  people: Record<PersonId, PersonInfo>;
  entries: Entry[];
  /** Plans past the weeks shown on the home screen, for up to a year or so. A repeating one only appears here if it hasn't started yet. */
  later: Entry[];
  days: Record<PersonId, Record<string, DayLevel>>;
  open: string[];
  countdown: { id: string; title: string; date: string } | null;
  feelings: Record<PersonId, Feeling | null>;
  battery: Record<PersonId, BatteryView | null>;
  fun: Record<PersonId, FunView | null>;
  pictures: PictureInfo[];
  scenes: Scenes;
  looks?: Record<string, LookName>;
  keen: { mine: boolean; match: boolean };
  prefs: Prefs;
  /** This person's own one-tap lines. The other person's are never sent. */
  lines: string[];
  words: OwnWords;
  /** Missing from a copy that an older version saved, like the two below. */
  say?: Say;
  /** What fills someone's day, in the order they tapped it. */
  why?: Record<PersonId, Record<string, string[]>>;
  /** Someone's week in a few words, by its Monday. */
  weeks?: Record<PersonId, Record<string, string>>;
  planner: boolean;
  /** Whether the shared calendar and storage are in this person's own account. */
  host: boolean;
  /** Written by the host, for the other person. */
  opening: Opening | null;
  /** Whether this person's own phone is adding its calendar. Only ever about the person asking. */
  sharing: boolean;
}

export interface Suggestion {
  id: string; type: EntryType; site?: string; startDate: string; endDate: string; start?: string; end?: string;
  title?: string; note?: string; owner?: 'both';
  /** Something the list didn't say, worth asking before it goes in. */
  ask?: 'who';
}
/** A plan that came from the list and has since changed there. now: what the list says today; missing when the line has gone. */
export interface Change { id: string; was: Entry; now?: Suggestion }

export interface WidgetData {
  v: 1; name: string; today: string; level: string; kind: DayKind | Level; feeling?: string; sticker?: string; line: string;
  /** How this person has the two of them drawn: the start of a file name in pair/. */
  couple: string;
  /** Something both are looking forward to is today. */
  party?: true;
}

export type Request =
  | { action: 'state' }
  /** id: the same for every try at saving one new plan, so that trying again can't make two. */
  | { action: 'add'; entry: EntryDraft; id?: string }
  /** was: the plan as it stood when the panel was opened. Only what differs from it is changed. */
  | { action: 'edit'; entryId: string; entry: EntryDraft; was?: EntryDraft; scope?: Scope; id?: string }
  | { action: 'delete'; entryId: string; scope?: Scope }
  | { action: 'undo'; token: string }
  | { action: 'owner'; entryId: string; owner: Owner }
  | { action: 'hide'; entryId: string; hidden: boolean }
  | { action: 'level'; date: string; level: Level | null }
  /** Several days in one go. null: worked out from the plans again. */
  | { action: 'levels'; levels: Record<string, Level | null>; why?: Record<string, string[]> }
  | { action: 'week'; monday: string; says: string | null }
  | { action: 'say'; say: Partial<Say> & { levels?: LevelNames } }
  /** Whole days of this person's own quick kind, put in and taken out. */
  | { action: 'days'; add: string[]; remove: string[] }
  | { action: 'feeling'; feeling: Feeling | null }
  | { action: 'battery'; word: BatteryWord | null }
  | { action: 'prefs'; prefs: Partial<Prefs> }
  | { action: 'keen'; keen: boolean }
  | { action: 'fun'; fun: FunDraft | null }
  | { action: 'lines'; lines: string[] }
  | { action: 'words'; words: OwnWords }
  | { action: 'keep'; pictureId: string; keep: boolean }
  | { action: 'scene-add'; id?: string; upload: string; when: When; ink: 'dark' | 'light'; ground: string; sky: string; set?: PictureSet; solo?: boolean; words?: string; means?: string }
  | { action: 'scene-when'; pictureId: string; when: When }
  | { action: 'scene-words'; pictureId: string; words: string; means: string }
  | { action: 'scene-solo'; pictureId: string; solo: boolean }
  | { action: 'scene-show'; scene: string; on: boolean }
  | { action: 'scene-remove'; pictureId: string }
  | { action: 'picture'; pictureId: string }
  /** keep: leave the photo that is already with it. */
  | { action: 'opening'; opening: { note: string; upload?: string; keep?: boolean } | null }
  /** Looking back: one month, or the latest with something in it. */
  | { action: 'record'; month?: string }
  /** Takes this person's own part of a day out of it. */
  | { action: 'forget'; date: string }
  | { action: 'suggestions' }
  | { action: 'approve'; items: { id: string; title?: string; note?: string }[] }
  | { action: 'dismiss'; ids: string[] }
  | { action: 'calendar-stop' }
  /** A better translation of a plan's title, remembered for next time; empty goes back to the automatic one. */
  | { action: 'fix-words'; entryId: string; says?: string; note?: string }
  /** calendar: plans from this phone's own calendar, or null to take them all away. start: a new name each time the person switches it on. */
  | { action: 'widget'; calendar?: OwnPlan[] | null; start?: string };

export type Failure = 'key' | 'refused' | 'invalid' | 'gone' | 'busy' | 'offline' | 'too-big' | 'not-image' | 'full' | 'pattern';
export interface Reply {
  ok: boolean;
  error?: Failure;
  state?: Snapshot;
  undo?: string;
  picture?: string;
  suggestions?: Suggestion[];
  changes?: Change[];
  /** Newest first, both the months and the days. */
  record?: { month: string; months: string[]; days: PastDay[] };
  notRecognised?: number;
  needsChecking?: number;
  widget?: WidgetData;
  /** Sharing was stopped from the app, so the phone's widget should stop sending. */
  stopped?: boolean;
}
