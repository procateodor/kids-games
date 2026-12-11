import { eq } from 'drizzle-orm';
import type { MePatch, MeResponse } from '@poiana/shared';
import type { Db } from '../../db/client';
import { user } from '../../db/schema';
import { AppError } from '../../lib/errors';
import { ownView } from './policy';

export async function readMe(db: Db, userId: string): Promise<MeResponse> {
  const row = await db.query.user.findFirst({ where: eq(user.id, userId) });
  if (!row) throw new AppError('auth.required');           // the session outlived its account
  return ownView(row);
}

export async function updateMe(db: Db, userId: string, patch: MePatch): Promise<MeResponse> {
  await db.update(user).set({ ...patch, updatedAt: new Date() }).where(eq(user.id, userId));
  return readMe(db, userId);
}
