import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { createApp } from '../../src/app';
import { loadConfig } from '../../src/config';
import { createDb } from '../../src/db/client';
import { runMigrations } from '../../src/db/migrate';
import { startQueue } from '../../src/jobs/queue';
import { createLimiters } from '../../src/lib/rate-limit';
import { createReadiness } from '../../src/lib/readiness';
import { createSwitches } from '../../src/lib/switches';
import { sync } from '../../src/modules/sync/service';
import { newId, type SyncEvent } from '@poiana/shared';
import { captureLog, testEnv } from '../helpers';
import { createSigner } from '../../src/lib/crypto';

/**
 * Against a real PostgreSQL 18 (doc 16 §11): `DATABASE_URL` names a server where this test may create and drop a database.
 * CI starts one as a service container; locally: `docker compose -f infra/docker-compose.yml up -d postgres`.
 */
const ADMIN_URL = process.env.DATABASE_URL;
const NAME = `poiana_it_${process.pid}`;
const dbUrl = () => { const u = new URL(ADMIN_URL!); u.pathname = `/${NAME}`; return u.toString(); };
const DIR = 'src/db/migrations';

describe.skipIf(!ADMIN_URL)('real database', () => {
  let admin: pg.Pool;
  beforeAll(async () => {
    admin = new pg.Pool({ connectionString: ADMIN_URL, max: 1 });
    await admin.query(`drop database if exists ${NAME}`);
    await admin.query(`create database ${NAME}`);
  });
  afterAll(async () => {
    // Pools closed by the tests can leave their sessions for a moment; the forced drop would then end them under a client.
    for (let i = 0; i < 50; i++) {
      const { rows } = await admin.query('select count(*)::int as n from pg_stat_activity where datname = $1', [NAME]);
      if (rows[0].n === 0) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    await admin.query(`drop database if exists ${NAME} with (force)`);
    await admin.end();
  });

  it('readiness: 503 before the migration, 200 at it and with a newer one, 503 while draining', async () => {
    const { pool } = createDb(dbUrl(), 2);
    let draining = false;
    const ready = createReadiness(pool, __MIGRATION_WHEN__, { started: () => true, draining: () => draining, queue: () => true });
    const config = loadConfig(testEnv({ DATABASE_URL: dbUrl() }) as NodeJS.ProcessEnv);
    const { db, pool: appPool } = createDb(dbUrl(), 2);
    const app = createApp({ config, db, log: captureLog().log, limits: createLimiters(null), now: () => new Date(), jobs: { send: async () => {} },
      switches: createSwitches(db, config.flags), ready, themeScriptHash: 'sha256-test', signer: await createSigner({}) });

    const behind = await app.request('/api/readyz');
    expect(behind.status).toBe(503);
    expect(await behind.json()).toMatchObject({ database: true, migrations: false });

    await runMigrations(dbUrl(), DIR);
    expect((await app.request('/api/readyz')).status).toBe(200);

    // The next release's migration has run: this image stays ready (expand, then contract).
    await pool.query('insert into drizzle.__drizzle_migrations (hash, created_at) values ($1, $2)', ['next-release', __MIGRATION_WHEN__ + 86_400_000]);
    expect((await app.request('/api/readyz')).status).toBe(200);

    draining = true;
    expect(await (await app.request('/api/readyz')).json()).toMatchObject({ ok: false, accepting: false });
    await pool.end();
    await appPool.end();
  });

  it('migrations run from empty to current and are repeatable', async () => {
    await runMigrations(dbUrl(), DIR);
    await runMigrations(dbUrl(), DIR);
    const pool = new pg.Pool({ connectionString: dbUrl(), max: 1 });
    try {
      const tables = (await pool.query("select table_name from information_schema.tables where table_schema = 'public' order by 1")).rows.map((r) => r.table_name as string);
      expect(tables).toEqual([
        'account', 'audit_log', 'auth_rate_limit', 'billing_customer', 'class', 'class_level_state', 'consent', 'device', 'device_pairing', 'email_log',
        'entitlement_grant', 'feature_switch', 'invitation', 'licence', 'member', 'organization', 'privacy_export', 'privacy_request', 'progress_event', 'rate_limit', 'reminder_sent',
        'school_request', 'session', 'subscription', 'two_factor', 'user', 'verification', 'webhook_event',
      ]);
      const id = (await pool.query('select uuidv7()::text as id')).rows[0].id as string;
      expect(id).toMatch(/^[0-9a-f-]{14}7/);
    } finally { await pool.end(); }
  });

  it('a switch row wins over its default after a restart; the shared limiter stores its counters', async () => {
    const { pool, db } = createDb(dbUrl(), 2);
    const first = createSwitches(db, { maintenance: false, errorReporting: false, trial: true, plusContent: true, checkout: false });
    await first.refresh();
    await first.set('maintenance', true);
    const restarted = createSwitches(db, { maintenance: false, errorReporting: false, trial: true, plusContent: true, checkout: false });
    await restarted.refresh();
    expect(restarted.current().maintenance).toBe(true);
    await restarted.set('maintenance', false);

    const limits = createLimiters(pool);
    await limits.public!.consume('203.0.113.0');
    const rows = (await pool.query("select key from rate_limit where key like 'public%'")).rows;
    expect(rows).toHaveLength(1);
    await pool.end();
  });

  it('the job queue starts, sends a job and stops', async () => {
    const log = captureLog().log;
    const seen: object[] = [];
    const queue = await startQueue(dbUrl(), log, { 'it.probe': async (data) => { seen.push(data); } });
    expect(queue.started()).toBe(true);
    await queue.send('it.probe', { n: 1 });
    for (let i = 0; i < 40 && seen.length === 0; i++) await new Promise((r) => setTimeout(r, 250));
    expect(seen).toEqual([{ n: 1 }]);
    await queue.stop();
    expect(queue.started()).toBe(false);
  });

  it('concurrent syncs to one class: a device reading by cursor sees every event exactly once', async () => {
    const { pool, db } = createDb(dbUrl(), 10);
    const [owner] = (await pool.query("insert into \"user\" (id, name, email, email_verified, created_at, updated_at) values ($1, 'T', 't@example.test', true, now(), now()) returning id", [newId()])).rows as { id: string }[];
    const [cls] = (await pool.query('insert into class (owner_id, name) values ($1, $2) returning id', [owner!.id, 'Concurentă'])).rows as { id: string }[];
    const now = new Date();
    const ev = (i: number): SyncEvent => ({ type: 'attempt.completed', id: newId(now.getTime() - 100_000 + i), levelId: `nav-0${1 + (i % 9)}`, gameId: 'drumul-lui-tup',
      occurredAt: new Date(now.getTime() - 100_000 + i).toISOString(), durationMs: 1000, moves: 1, runs: 1, retries: 0, hintsShown: 0, restarts: 0 });
    const all = Array.from({ length: 200 }, (_, i) => ev(i));
    // A reader polls by cursor while 20 writers send 10 events each at the same time.
    const seen: string[] = [];
    let cursor: string | null = null;
    let writing = true;
    const reader = (async () => {
      while (writing || cursor === null) {
        const r = await sync(db, { kind: 'user', userId: owner!.id }, { classId: cls!.id, cursor, events: [] }, now);
        seen.push(...r.changes.map((e) => e.id)); cursor = r.cursor;
      }
      for (;;) { const r = await sync(db, { kind: 'user', userId: owner!.id }, { classId: cls!.id, cursor, events: [] }, now); seen.push(...r.changes.map((e) => e.id)); cursor = r.cursor; if (!r.more) break; }
    })();
    await Promise.all(Array.from({ length: 20 }, (_, w) => sync(db, { kind: 'user', userId: owner!.id }, { classId: cls!.id, cursor: null, events: all.slice(w * 10, w * 10 + 10) }, now)));
    writing = false;
    await reader;
    expect(seen.length).toBe(200);
    expect(new Set(seen).size).toBe(200);
    const states = (await pool.query('select sum(completions)::int as n from class_level_state where class_id = $1', [cls!.id])).rows[0] as { n: number };
    expect(states.n).toBe(200);
    await pool.end();
  });
});
