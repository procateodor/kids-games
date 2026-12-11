import { scrubReport } from '@poiana/shared';

/**
 * The relay of the web app's error reports (doc 21 §5.3, doc 19 §7: "in account mode, scrubbed technical reports
 * relayed through the API"). The browser sends the SDK's envelope to its own origin; this keeps only `event` items,
 * scrubs each again, and forwards them to the provider with the web project's address. Sessions, client reports,
 * replays, attachments, profiles and anything else are dropped.
 */
export interface Dsn { origin: string; projectId: string; publicKey: string; href: string }

export function parseDsn(dsn: string): Dsn | null {
  try {
    const u = new URL(dsn);
    const projectId = u.pathname.replace(/^\/+/, '').split('/').pop() ?? '';
    if (!u.username || !/^\d+$/.test(projectId)) return null;
    return { origin: `${u.protocol}//${u.host}`, projectId, publicKey: u.username, href: dsn };
  } catch { return null; }
}

/** The ingest address of a project's envelopes. */
export const envelopeUrl = (d: Dsn) => `${d.origin}/api/${d.projectId}/envelope/`;

/**
 * Returns the envelope to forward, or null if there is nothing to forward. The envelope must name the web project
 * (its key); its events are scrubbed and re-serialised with lengths recomputed.
 */
export function relayEnvelope(body: string, web: Dsn): string | null {
  const lines = body.split('\n');
  let header: Record<string, unknown>;
  try { header = JSON.parse(lines[0] ?? '') as Record<string, unknown>; } catch { return null; }
  const named = typeof header.dsn === 'string' ? parseDsn(header.dsn) : null;
  if (!named || named.publicKey !== web.publicKey || named.projectId !== web.projectId) return null;
  const out: string[] = [];
  for (let i = 1; i + 1 < lines.length; i += 2) {
    let item: { type?: unknown };
    try { item = JSON.parse(lines[i]!) as { type?: unknown }; } catch { return null; }
    if (item.type !== 'event') continue;
    let event: object;
    try { event = JSON.parse(lines[i + 1]!) as object; } catch { continue; }
    const payload = JSON.stringify(scrubReport(event));
    out.push(JSON.stringify({ type: 'event', length: Buffer.byteLength(payload) }), payload);
  }
  if (!out.length) return null;
  const head = { event_id: typeof header.event_id === 'string' ? header.event_id : undefined, sent_at: new Date().toISOString(), dsn: web.href };
  return [JSON.stringify(head), ...out].join('\n') + '\n';
}
