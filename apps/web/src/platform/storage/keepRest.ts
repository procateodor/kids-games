/**
 * What a newer version of the app has written and this one does not know (D-279). Without the internet an older copy may
 * open on the same records: it reads what it can, and what it left out went with its next write. So what a record held
 * (`theirs`), what this version made of it (`base`) and what it writes now (`ours`) are put together again: a part this
 * version has not changed stays as it was written, and only what the child has done since is new.
 */
type Part = Record<string, unknown>;
const isPart = (v: unknown): v is Part => !!v && typeof v === 'object' && !Array.isArray(v);
const same = (a: unknown, b: unknown): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);

/** Whether a record held anything this version did not take as it was. */
export const hasRest = (theirs: unknown, base: unknown): boolean =>
  (isPart(theirs) && isPart(base) ? Object.keys(theirs).some((k) => hasRest(theirs[k], base[k])) : !same(theirs, base));

export function keepRest(theirs: unknown, base: unknown, ours: unknown): unknown {
  if (theirs === undefined || same(theirs, base)) return ours;
  if (same(ours, base)) return theirs;
  if (!isPart(theirs) || !isPart(base) || !isPart(ours)) return ours;
  const out: Part = {};
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(ours)])) {
    // (read and since taken away by this version: gone. Never read: not this version's to take away)
    if (!(k in ours) && k in base) continue;
    out[k] = k in ours ? keepRest(theirs[k], base[k], ours[k]) : theirs[k];
  }
  return out;
}
