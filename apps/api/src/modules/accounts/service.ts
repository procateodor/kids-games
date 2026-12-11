import { and, desc, eq } from 'drizzle-orm';
import type { ConsentsResponse, MePatch, MeResponse } from '@poiana/shared';
import type { Db } from '../../db/client';
import { consent, user } from '../../db/schema';
import { AppError } from '../../lib/errors';

export async function readMe(db: Db, userId: string): Promise<MeResponse> {
  const row = await db.query.user.findFirst({ where: eq(user.id, userId) });
  if (!row) throw new AppError('auth.required');           // the session outlived its account
  return {
    id: row.id, name: row.name, email: row.email, emailVerified: row.emailVerified,
    locale: row.locale === 'en' ? 'en' : 'ro', twoFactorEnabled: row.twoFactorEnabled === true, staff: row.staff === true,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function updateMe(db: Db, userId: string, patch: MePatch): Promise<MeResponse> {
  await db.update(user).set({ ...patch, updatedAt: new Date() }).where(eq(user.id, userId));
  return readMe(db, userId);
}

/** The newest acceptance of each document. */
export async function readConsents(db: Db, userId: string): Promise<ConsentsResponse> {
  const rows = await db.select().from(consent).where(eq(consent.userId, userId)).orderBy(desc(consent.acceptedAt));
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (!latest.has(r.document)) latest.set(r.document, r);
  return { consents: [...latest.values()].map((r) => ({ document: r.document as 'terms' | 'privacy', version: r.version, acceptedAt: r.acceptedAt.toISOString() })) };
}

export async function acceptConsent(db: Db, userId: string, document: 'terms' | 'privacy', version: string): Promise<ConsentsResponse> {
  const [current] = await db.select().from(consent).where(and(eq(consent.userId, userId), eq(consent.document, document))).orderBy(desc(consent.acceptedAt)).limit(1);
  if (current?.version !== version) await db.insert(consent).values({ userId, document, version });
  return readConsents(db, userId);
}
