import type { CharacterId } from '@poiana/ui';
import { SETTINGS_KEY, SETTINGS_VERSION, defaultSettings, useSettings, type Settings } from '@/platform/settings/settingsStore';
import { CHILD_KEYS } from './keys';
import { storageStatus, unsaved } from './safeStorage';
import { answered, asks, unanswered } from './turn';
import { WHO_KEY, keyOf, several, who } from './who';
// (one chunk with the watch over two tabs, which main.tsx starts from here: another name in the first load costs more)
export { startFollowing } from './follow';

/**
 * The children of this device: „Cine se joacă?”. Up to six, each with a record of their own (who.ts). Every change is one
 * write of `poiana.who.v1`, so it is either made or not made, whatever interrupts it; the records themselves are never
 * moved or copied (but once: `adopt`). Nothing here is about a person: a child is an id made at random and the face of a friend.
 */

export const KIDS_MAX = 6;
/** The faces there are to choose from; no two children have the same one. */
export const FACES: readonly CharacterId[] = ['tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'];

export interface Kid {
  /** `''` is the first child, whose keys are the plain ones. */
  id: string;
  face: CharacterId;
}

export interface Family {
  /** Who plays on the device now. (Who plays on this page is `who`: another tab may have changed it since.) */
  now: string;
  kids: Kid[];
  /** Written by a newer version of the app: read, never changed. */
  newer: boolean;
}

/** Why a change was not made. */
export type Refusal = 'full' | 'last' | 'newer' | 'storage';

const VERSION = 1;
type Stored = Record<string, unknown>;
const isObject = (v: unknown): v is Stored => !!v && typeof v === 'object' && !Array.isArray(v);
const isId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]*$/.test(v);
const isFace = (v: unknown): v is CharacterId => (FACES as readonly unknown[]).includes(v);

/** What is stored: nothing yet, something that cannot be read, or the list. */
function stored(): Stored | 'none' | 'broken' {
  let raw: string | null;
  try { raw = localStorage.getItem(WHO_KEY); } catch { return 'none'; }
  if (raw === null) return 'none';
  try { const v = JSON.parse(raw) as unknown; return isObject(v) ? v : 'broken'; } catch { return 'broken'; }
}

const allKeys = (): string[] => {
  try { return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!); } catch { return []; }
};
const RECORD = /^(poiana\.[\w.]+)@([\w-]+)(\.corrupt)?$/;
const goneOf = (s: Stored | string): string[] => (isObject(s) && Array.isArray(s.gone) ? s.gone.filter(isId) : []);

/** Whether a child has played, or made something: the first one under the plain names (a page that was only opened writes there too). What cannot be read counts. */
function lived(id = ''): boolean {
  const some = (v: unknown) => !!v && Object.keys(v).length > 0;
  const has = (key: (typeof CHILD_KEYS)[number], what: (state: any) => boolean) => {   // eslint-disable-line @typescript-eslint/no-explicit-any -- whatever was stored
    try { const own = keyOf(key, id), raw = unsaved.get(own) ?? localStorage.getItem(own); if (raw === null) return false; try { return what((JSON.parse(raw) as { state: unknown }).state); } catch { return true; } } catch { return false; }
  };
  return has('poiana.gamification.v1', ({ data }) => data.stats?.runs > 0 || data.xp?.total > 0 || some(data.saves)) || has('poiana.progress.v1', ({ levels }) => some(levels))
    || has('poiana.avatar.v1', ({ look, name, wish }) => !!(look || name || wish)) || has('poiana.hub.v1', ({ favourites, played }) => some(favourites) || some(played));
}

/** The list with what this version does not know left in each entry, and everyone who has a record in it. */
function kidsOf(s: Stored | string): Kid[] {
  const kids: Kid[] = [];
  const join = (id: string, more: Partial<Kid> = {}) => {
    if (kids.some((k) => k.id === id)) return;
    const free = (f: unknown): f is CharacterId => isFace(f) && !kids.some((k) => k.face === f);
    kids.push({ ...more, id, face: free(more.face) ? more.face : FACES.find(free) ?? FACES[0]! });
  };
  const gone = goneOf(s);
  const listed = isObject(s) && Array.isArray(s.kids) ? s.kids.filter(isObject).filter((k) => isId(k.id) && !gone.includes(k.id)) : [];
  const others = allKeys().map((k) => RECORD.exec(k)?.[2]).filter((id) => id && !gone.includes(id));
  // (the first child is there unless a list that can be read says otherwise; when it cannot, unless only others have records)
  if (!listed.length && !gone.includes('') && (!others.length || CHILD_KEYS.some((k) => allKeys().includes(k)))) join('');
  for (const k of listed) join(k.id as string, k as Partial<Kid>);
  if (isObject(s) && isId(s.now) && !gone.includes(s.now)) join(s.now);
  // (a list that can be read but has lost the first child, whose things are here)
  if (listed.length && !gone.includes('') && !kids.some((k) => !k.id) && lived()) join('');
  // a child whose place in the list was lost (a broken value, two tabs at once) is found again by their record
  for (const id of others) join(id!);
  if (!kids.length) join('');
  return kids;
}

/** The children as they are now, read afresh each time: another tab may have changed them. */
export function family(): Family {
  const s = stored();
  const kids = kidsOf(s);
  const now = isObject(s) && isId(s.now) && kids.some((k) => k.id === s.now) ? s.now : kids[0]!.id;
  return { now, kids, newer: isObject(s) && typeof s.v === 'number' && s.v > VERSION };
}

/** The one write behind every change; what this version does not know in the record stays. Whether it was made. */
function commit(change: { now?: string; kids?: Kid[]; gone?: string[]; swept?: boolean; at?: number }): boolean {
  const s = stored();
  const { now, kids, newer } = family();
  try {
    if (s === 'broken') localStorage.setItem(`${WHO_KEY}.corrupt`, localStorage.getItem(WHO_KEY)!);
  } catch { /* the copy is a courtesy: without room for it the list is still put right */ }
  try {
    // (of a newer version's list only whose turn it is may change: its other parts may mean something else by then)
    const all = { ...(isObject(s) ? s : {}), ...(newer ? {} : { v: VERSION, now, kids, gone: goneOf(s) }), ...change };
    // (nobody is both here and gone)
    if (!newer) all.gone = (all.gone as string[]).filter((id) => !(all.kids as Kid[]).some((k) => k.id === id));
    localStorage.setItem(WHO_KEY, JSON.stringify(all));
    return true;
  } catch { return false; }
}

/** Everything a child has on the device goes, their own keys only. */
function sweep(id: string): void {
  const own = id
    ? allKeys().filter((k) => RECORD.exec(k)?.[2] === id)
    : CHILD_KEYS.flatMap((k) => [k, `${k}.corrupt`]);
  for (const k of own) { try { localStorage.removeItem(k); } catch { /* storage blocked: nothing kept */ } }
}

/** Of the settings, those that are the tablet's: they stay as they are whoever plays (the rest are each child's). The language is the family's: a parent's English was gone with the next face. */
export const TABLET_SETTINGS = ['muted', 'soundAsked', 'homeAsked', 'sfxVolume', 'voiceVolume', 'classroomMode', 'classroomPromptSeen', 'className', 'welcomed', 'locale'] as const satisfies readonly (keyof Settings)[];

/** Hands the tablet's settings on to the child whose turn comes. A new child also starts in the look of now. */
function handOver(id: string, isNew = false): boolean {
  const mine = useSettings.getState();
  const key = keyOf(SETTINGS_KEY, id);
  const tablet = Object.fromEntries(TABLET_SETTINGS.map((k) => [k, mine[k]]));
  let theirs: Stored = {};
  try { const v = JSON.parse(localStorage.getItem(key) ?? 'null') as unknown; if (isObject(v) && isObject(v.state)) theirs = v; } catch { /* unreadable: it starts again */ }
  // (high contrast is for one pair of eyes, not for the next child's)
  const first = isNew ? { theme: mine.theme === 'contrast' ? 'system' : mine.theme, brand: mine.brand } : {};
  try {
    localStorage.setItem(key, JSON.stringify({ version: SETTINGS_VERSION, ...theirs, state: { ...defaultSettings, ...first, ...(theirs.state as Stored | undefined), ...tablet } }));
    return true;
  } catch { return false; }
}

/** An id that was never used here. */
function newId(): string {
  const taken = new Set([...allKeys().map((k) => RECORD.exec(k)?.[2]), ...goneOf(stored()), ...family().kids.map((k) => k.id)]);
  for (;;) {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => 'abcdefghijkmnpqrstuvwxyz23456789'[n % 32]).join('');
    if (!taken.has(id)) return id;
  }
}

/** Whether one more child finds a place in the list. */
export const hasRoom = (): boolean => { const { kids, newer } = family(); return !newer && kids.length < KIDS_MAX; };

/** The children who are in the list and have done nothing yet: a new child may have one of these places. (One alone on the device is its child, however new.) */
export function unplayed(): Kid[] {
  const { kids } = family();
  return kids.length > 1 ? kids.filter((k) => !lived(k.id)) : [];
}

/** One more child, with a record of their own from the first minute; `plays`: it is their turn at once, in the same write. */
export function addKid(face: CharacterId, plays = false): Kid | Refusal {
  const f = family();
  if (f.newer) return 'newer';
  if (f.kids.length >= KIDS_MAX) return 'full';
  const kid: Kid = { id: newId(), face: f.kids.some((k) => k.face === face) ? FACES.find((x) => !f.kids.some((k) => k.face === x))! : face };
  // (the tablet is often handed to the new child right away: the next step into the games asks who plays, turn.ts, and does
  // not take it for the one who played until now)
  if (handOver(kid.id, true) && commit({ now: plays ? kid.id : f.now, kids: [...f.kids, kid], at: plays ? Date.now() : 0 })) { unanswered(); return kid; }
  sweep(kid.id);
  return 'storage';
}

/** Another face for a child. */
export function changeFace(id: string, face: CharacterId): Refusal | null {
  const f = family();
  if (f.newer) return 'newer';
  if (f.kids.some((k) => k.face === face)) return null;
  return commit({ kids: f.kids.map((k) => (k.id === id ? { ...k, face } : k)) }) ? null : 'storage';
}

/**
 * The one way a record goes: the list lets go of its id for good, then the record is deleted, so an interruption never
 * leaves a child with half of one. An id let go of is never used again, the first child's `''` too: a page of theirs still
 * open in another tab belongs to nobody from here on and can bring nothing back (follow.ts, `mend`). `swept` says that the
 * plain names are empty since: what is found there later is not what was to go.
 */
function letGo(ids: readonly string[], change: { now: string; kids: Kid[] }): boolean {
  const first = ids.includes('');
  const all = { ...change, gone: [...new Set([...goneOf(stored()), ...ids])], ...(first ? { swept: false } : {}) };
  // (a full device has no room for the longer list: the least of what is to be deleted anyway goes first, and comes back if that was not enough)
  if (!commit(all)) {
    const least = new Map<string, string>();
    try {
      for (const id of ids) for (const k of [`${keyOf('poiana.gamification.v1', id)}.corrupt`, keyOf('poiana.hub.v1', id)]) {
        const v = localStorage.getItem(k);
        if (v !== null) { least.set(k, v); localStorage.removeItem(k); }
      }
    } catch { /* storage blocked */ }
    if (!commit(all)) {
      for (const [k, v] of least) { try { localStorage.setItem(k, v); } catch { /* it was there a moment ago: there is room */ } }
      return false;
    }
  }
  if (ids.includes(who)) storageStatus.closed = true;
  ids.forEach(sweep);
  if (first) commit({ swept: true });
  return true;
}

/**
 * Takes a child off the device with everything they have (the screen has asked first). If it is the one who plays on this
 * page, the page keeps nothing from here on, and the caller loads another.
 */
export function removeKid(id: string): Refusal | null {
  const f = family();
  const kids = f.kids.filter((k) => k.id !== id);
  if (f.newer) return 'newer';
  if (!kids.length) return 'last';
  if (kids.length === f.kids.length) return null;
  const now = f.now === id ? kids[0]!.id : f.now;
  if (f.now === id) handOver(now);
  return letGo([id], { now, kids }) ? null : 'storage';
}

/** Everything a child has goes, their character too, and they begin again as on a new device, with the same friend. */
export function renewKid(id: string): Refusal | null {
  const f = family();
  if (f.newer) return 'newer';
  if (!f.kids.some((k) => k.id === id)) return null;
  const fresh = newId();
  if (!letGo([id], { now: f.now === id ? fresh : f.now, kids: f.kids.map((k) => (k.id === id ? { ...k, id: fresh } : k)) })) return 'storage';
  handOver(fresh, true);
  return null;
}

/** Everything of every child goes and one new child is left, as on a new device; the language, the look and the sound stay. */
export function removeAll(): Refusal | null {
  const f = family();
  if (f.newer) return 'newer';
  const id = newId();
  if (!letGo(['', ...f.kids.map((k) => k.id)], { now: id, kids: [{ id, face: FACES[0]! }] })) return 'storage';
  storageStatus.closed = true;
  handOver(id, true);
  return null;
}

/**
 * The adult signed out of the server's account: no child of this device sends their levels to one of its classes any
 * more (`activeClassId` is each child's own setting). Everything they have here stays.
 */
export function leaveClasses(): void {
  for (const { id } of family().kids) {
    if (id === who) continue;
    const key = keyOf(SETTINGS_KEY, id);
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? 'null') as { state?: Partial<Settings> } | null;
      if (v?.state?.activeClassId && v.state.activeClassId !== 'local') localStorage.setItem(key, JSON.stringify({ ...v, state: { ...v.state, activeClassId: 'local' } }));
    } catch { /* unreadable or blocked: the settings store starts it again */ }
  }
}

/** Somebody is at the games here: from now on it is a while until they ask again who plays (turn.ts). Not before they have been answered. */
export function stillHere(): void {
  // (no room for it: then at least this page knows, or it would ask a child who is playing every half an hour)
  if (several() && !asks() && !commit({ at: Date.now() })) answered();
}

/** Before the page is left for another: writes once more what found no room. Whether everything is kept now. */
export function saveAgain(): boolean {
  if (storageStatus.closed) return true;               // (nothing of it is to be kept)
  for (const [k, v] of unsaved) { try { localStorage.setItem(k, v); unsaved.delete(k); } catch { /* still no room */ } }
  return !unsaved.size;
}

/** Loads a page of the app from its start (apart, so tests can stand in for the browser). */
export const page = {
  load: (path: string) => { location.replace(import.meta.env.BASE_URL + path); },
  again: () => { location.reload(); },
  /** Whether a page can be loaded at all: always once the app is saved on the device, else only with the internet. */
  async can(): Promise<boolean> {
    try { if ((await navigator.serviceWorker?.getRegistration())?.active) return true; } catch { /* no worker here */ }
    try { await fetch(import.meta.env.BASE_URL, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000) }); return true; } catch { return false; }
  },
};

/**
 * This page gives its place to another (`go`), when the child on it is not the one who plays any more: only once a page can
 * come at all, and once nothing they won is only in this one's memory. Otherwise it stays, and the answer is why.
 */
export async function makeWay(go: () => void = page.again): Promise<'away' | 'offline' | 'storage'> {
  if (!(await page.can())) return 'offline';
  if (!saveAgain()) return 'storage';
  go();
  return 'away';
}

/**
 * Whose turn it is. `here`: the one who already plays on this page. `away`: another child's page is on its way (this one
 * is over). Otherwise nothing has changed: `gone` (taken off in another tab), `offline` (the app is not saved on the
 * device yet and there is no internet, so the new page could not come), `storage` (no room to keep who
 * plays, or what the one who played here has won). `to` is the page of the games they were on their way to.
 */
export async function play(id: string, to = '/jocuri/'): Promise<'here' | 'away' | 'gone' | 'offline' | 'storage'> {
  const here = () => family().kids.some((k) => k.id === id);
  if (!here()) return 'gone';
  if (id === who) {
    if (!commit({ now: id, at: Date.now() }) && family().now !== id) return 'storage';
    answered();                                        // (it may have found no room: this page knows it all the same)
    return 'here';
  }
  if (!(await page.can())) return 'offline';
  if (!here()) return 'gone';                          // (taken off in another tab while this one waited)
  if (!saveAgain()) return 'storage';                  // (what is only in this page's memory would go with it)
  handOver(id);
  if (!commit({ now: id, at: Date.now() })) return 'storage';
  page.load(to.slice(1));
  return 'away';
}

/**
 * A new child who plays from now on, chosen on „Cine se joacă?” (New.tsx): added only once their page can come and nothing
 * of the one who played here would be lost with this one; otherwise nobody is added and nothing has changed.
 */
export async function welcome(face: CharacterId): Promise<'away' | 'offline' | Refusal> {
  if (!(await page.can())) return 'offline';
  if (!saveAgain()) return 'storage';
  const kid = addKid(face, true);
  if (typeof kid === 'string') return kid;
  page.load('jocuri/');
  return 'away';
}

/**
 * The first child was taken off and everything of theirs had gone; what stands under the plain names now was played on an
 * older version of the app, served again for a while, which knows no other names. It becomes a child's of its own: their
 * things move to an id that is new. All of it, or (no room) nothing: then the next start tries again.
 */
function adopt(): void {
  const { kids } = family();
  const id = newId();
  if (!commit({ kids: [...kids, { id, face: FACES.find((f) => !kids.some((k) => k.face === f)) ?? FACES[0]! }] })) return;
  const moved: [from: string, to: string, value: string][] = [];
  const put = (from: string, to: string, value: string) => {
    // (written before the old one goes: a page cut off between the two has it twice, never not at all; only a full device moves it the other way)
    try { localStorage.setItem(to, value); localStorage.removeItem(from); return true; } catch { localStorage.removeItem(from); }
    try { localStorage.setItem(to, value); return true; } catch { localStorage.setItem(from, value); return false; }
  };
  for (const end of ['', '.corrupt']) for (const key of CHILD_KEYS) {
    const from = key + end, to = keyOf(key, id) + end, value = localStorage.getItem(from);
    if (value === null) continue;
    if (put(from, to, value)) { moved.push([from, to, value]); continue; }
    for (const [f, t, v] of moved) put(t, f, v);
    commit({ kids });
    return;
  }
}

/**
 * At every start: a list that cannot be read, or that lost someone, is put right; what a tab wrote for a child after they
 * were taken off goes. On a device with one child there is nothing to do and nothing is written. Whether the list is right now.
 */
export function mend(): boolean {
  const { kids: there, newer, now } = family();
  // (a newer version's words may mean something else by then: nothing is deleted on them, and only a turn that is nobody's passes on)
  if (newer) return there.some((k) => k.id === who) || commit({ now });
  const was = stored();
  const goneNow = goneOf(was).filter((id) => !there.some((k) => k.id === id));
  goneNow.filter(Boolean).forEach(sweep);
  if (goneNow.includes('')) {
    if (isObject(was) && was.swept === true && lived()) adopt();
    else { sweep(''); if (isObject(was) && was.swept !== true) commit({ swept: true }); }
  }
  const s = stored();
  const kids = kidsOf(s);
  const back = kids.some((k) => goneOf(s).includes(k.id));  // (a list with nobody in it: the first child is there all the same)
  const listed = isObject(s) && Array.isArray(s.kids) ? s.kids.length : 0;
  // (a turn that is nobody's passes on)
  if (s === 'broken' || back || kids.length > Math.max(1, listed) || (isObject(s) && s.now !== family().now)) return commit({});
  return true;
}
