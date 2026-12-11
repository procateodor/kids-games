import { and, desc, eq } from 'drizzle-orm';
import type { ConsentsResponse } from '@poiana/shared';
import type { Db } from '../../db/client';
import { consent } from '../../db/schema';
import { needsRecord, type ConsentDocument } from './policy';

/** The newest acceptance of each document. */
export async function readConsents(db: Db, userId: string): Promise<ConsentsResponse> {
  const rows = await db.select().from(consent).where(eq(consent.userId, userId)).orderBy(desc(consent.acceptedAt));
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (!latest.has(r.document)) latest.set(r.document, r);
  return { consents: [...latest.values()].map((r) => ({ document: r.document as ConsentDocument, version: r.version, acceptedAt: r.acceptedAt.toISOString() })) };
}

export async function acceptConsent(db: Db, userId: string, document: ConsentDocument, version: string): Promise<ConsentsResponse> {
  const [current] = await db.select().from(consent).where(and(eq(consent.userId, userId), eq(consent.document, document))).orderBy(desc(consent.acceptedAt)).limit(1);
  if (needsRecord(current?.version, version)) await db.insert(consent).values({ userId, document, version });
  return readConsents(db, userId);
}

/** At sign-up: both documents, at the versions in force (doc 21 §4). */
export async function recordSignUpConsents(db: Db, userId: string, versions: Record<ConsentDocument, string>) {
  await db.insert(consent).values((Object.keys(versions) as ConsentDocument[]).map((document) => ({ userId, document, version: versions[document] })));
}
