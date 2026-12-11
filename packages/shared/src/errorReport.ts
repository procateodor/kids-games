/**
 * The scrubber of error reports (doc 21 §5.3), shared by the API and the web app so both send the same thing.
 * A report keeps only what helps fix a fault: the error's type and message with anything that could identify a
 * person replaced, the stack frames' files, functions and lines, the release, the environment, and the route
 * pattern as a tag. Everything else is removed: user, request (headers, cookies, body, query), breadcrumbs,
 * contexts, extra data, local variables and source lines.
 *
 * The SDK is configured to collect none of that in the first place; this is the second net.
 */

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const QUERY = /\?[^\s"'<>]*/g;
/** Long opaque strings: tokens, keys, hashes, codes. */
const TOKEN = /\b[A-Za-z0-9_-]{24,}\b/g;
const IPV4 = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
const DIGITS = /\b\d{6,}\b/g;

/** Replaces addresses, ids, query strings, tokens, IP addresses and long numbers in a piece of text. */
export function scrubText(text: string): string {
  return text
    .replace(EMAIL, '[email]')
    .replace(UUID, '[id]')
    .replace(QUERY, '?[query]')
    .replace(IPV4, '[ip]')
    .replace(TOKEN, '[token]')
    .replace(DIGITS, '[number]')
    .slice(0, 500);
}

/** A URL reduced to its path, with ids in the path replaced. */
export function scrubUrl(url: string): string {
  let path = url;
  try { path = new URL(url, 'http://x').pathname; } catch { /* keep as given */ }
  return scrubText(path.replace(QUERY, ''));
}

interface Frame { filename?: string; abs_path?: string; function?: string; module?: string; lineno?: number; colno?: number; in_app?: boolean; [k: string]: unknown }
interface ExceptionValue { type?: string; value?: string; mechanism?: { type?: string; handled?: boolean; [k: string]: unknown }; stacktrace?: { frames?: Frame[] }; [k: string]: unknown }

/**
 * Every data-collection option of the error-reporting SDK switched off (doc 21 §5: "v11's `dataCollection` options
 * must all be switched off"). Each side checks it against the SDK's exhaustive type, so a new option breaks the build.
 */
export const DATA_COLLECTION_OFF = {
  userInfo: false, cookies: false, httpHeaders: { request: false, response: false }, httpBodies: [] as never[], urlQueryParams: false,
  graphQL: { document: false, variables: false }, genAI: { inputs: false, outputs: false }, mcp: { inputs: false, outputs: false },
  databaseQueryData: false, queues: false, stackFrameVariables: false, frameContextLines: 0,
} as const;

/** Tags a report may keep; any other tag is dropped. */
export const REPORT_TAGS = ['route', 'status', 'job', 'build', 'screen'] as const;

/**
 * Returns a copy of a report holding only the allowed fields. Generic over the SDK's event type, so neither
 * package depends on the SDK's types here.
 */
export function scrubReport<E extends object>(event: E): E {
  const e = event as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of ['event_id', 'timestamp', 'platform', 'level', 'release', 'environment', 'sdk', 'type'] as const) if (e[k] !== undefined) out[k] = e[k];
  if (typeof e.message === 'string') out.message = scrubText(e.message);
  if (e.logentry && typeof e.logentry === 'object') {
    const m = (e.logentry as { message?: unknown }).message;
    if (typeof m === 'string') out.logentry = { message: scrubText(m) };
  }
  const values = (e.exception as { values?: ExceptionValue[] } | undefined)?.values;
  if (Array.isArray(values)) {
    out.exception = {
      values: values.map((v) => ({
        type: typeof v.type === 'string' ? scrubText(v.type) : undefined,
        value: typeof v.value === 'string' ? scrubText(v.value) : undefined,
        mechanism: v.mechanism ? { type: v.mechanism.type, handled: v.mechanism.handled } : undefined,
        stacktrace: v.stacktrace?.frames ? {
          frames: v.stacktrace.frames.map((f) => ({
            filename: f.filename ? scrubUrl(f.filename) : undefined,
            abs_path: f.abs_path ? scrubUrl(f.abs_path) : undefined,
            function: f.function, module: f.module, lineno: f.lineno, colno: f.colno, in_app: f.in_app,
          })),
        } : undefined,
      })),
    };
  }
  const tags = e.tags as Record<string, unknown> | undefined;
  if (tags && typeof tags === 'object') {
    const kept: Record<string, string> = {};
    for (const k of REPORT_TAGS) if (typeof tags[k] === 'string' || typeof tags[k] === 'number') kept[k] = scrubText(String(tags[k]));
    if (Object.keys(kept).length) out.tags = kept;
  }
  if (typeof e.transaction === 'string') out.transaction = scrubUrl(e.transaction);
  return out as E;
}
