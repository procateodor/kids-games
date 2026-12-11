import { outboxNotice } from '../progress/progressStore';
import type { OutboxEntry, SyncCursors } from './convert';

/**
 * `poiana.outbox.v1` and `poiana.sync.v1` (doc 10 §7.2): plain JSON in `localStorage`, read and written whole and
 * synchronously, so an attempt enters the outbox in the same tick as the progress write. Both are removed at sign-out
 * (`ACCOUNT_KEYS`). A failed write (storage full) keeps the in-memory copy for this session.
 */
export const OUTBOX_KEY = 'poiana.outbox.v1';
export const CURSORS_KEY = 'poiana.sync.v1';
/** Classes for which the „add this device's progress” question was asked (doc 10 §7.3). */
export const OFFERED_KEY = 'poiana.classes.v1';
export const OUTBOX_MAX = 2000;

/** Values whose last write failed (storage full or blocked): read from memory until a write succeeds again. */
const memory = new Map<string, unknown>();
function read<T>(key: string, fallback: T, valid: (v: unknown) => boolean): T {
  if (memory.has(key)) return memory.get(key) as T;
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) { const v = JSON.parse(raw) as unknown; if (valid(v)) return v as T; }
  } catch { /* unreadable: start empty */ }
  return fallback;
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); memory.delete(key); } catch { memory.set(key, value); }
}
const isEntry = (e: unknown): e is OutboxEntry =>
  !!e && typeof e === 'object' && typeof (e as OutboxEntry).classId === 'string' && typeof (e as OutboxEntry).event?.id === 'string';

export const readOutbox = (): OutboxEntry[] => read<unknown[]>(OUTBOX_KEY, [], Array.isArray).filter(isEntry);

/** Appends, skipping ids already waiting for the same class; past OUTBOX_MAX the oldest entries are dropped. */
export function appendOutbox(entries: readonly OutboxEntry[]): void {
  if (!entries.length) return;
  const box = readOutbox();
  const waiting = new Set(box.map((e) => `${e.classId}/${e.event.id}`));
  for (const e of entries) { const k = `${e.classId}/${e.event.id}`; if (!waiting.has(k)) { waiting.add(k); box.push(e); } }
  if (box.length > OUTBOX_MAX) { box.splice(0, box.length - OUTBOX_MAX); outboxNotice.dropped = true; }
  write(OUTBOX_KEY, box);
}

export function removeFromOutbox(classId: string, ids: Iterable<string>): void {
  const gone = new Set(ids);
  if (!gone.size) return;
  write(OUTBOX_KEY, readOutbox().filter((e) => e.classId !== classId || !gone.has(e.event.id)));
}

export const waitingFor = (classId: string) => readOutbox().filter((e) => e.classId === classId);

export const readCursors = (): SyncCursors =>
  read<SyncCursors>(CURSORS_KEY, {}, (v) => !!v && typeof v === 'object' && !Array.isArray(v));
export function writeCursor(classId: string, cursor: string | null): void {
  const all = { ...readCursors() };
  if (cursor === null) delete all[classId]; else all[classId] = cursor;
  write(CURSORS_KEY, all);
}

export const wasOffered = (classId: string) => read<string[]>(OFFERED_KEY, [], Array.isArray).includes(classId);
export const markOffered = (classId: string) => {
  const all = read<string[]>(OFFERED_KEY, [], Array.isArray);
  if (!all.includes(classId)) write(OFFERED_KEY, [...all, classId]);
};

/** Sign-out and unpairing: forget every account-mode key held in memory too (the caller removes them from storage). */
export const forgetMemory = () => memory.clear();
