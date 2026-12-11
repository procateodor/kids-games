// Entry point for the library's schema generator only (`npm run auth:generate`): the same configuration, with
// placeholder values and a database that is never connected. Never imported by the server.
import { createAuth } from './auth';
import { loadConfig } from '../config';
import { createDb } from '../db/client';

const { env } = loadConfig({
  APP_ENV: 'test', APP_ORIGIN: 'http://localhost:5173', DATABASE_URL: 'postgres://unused/unused',
  AUTH_SECRET: 'generator-only-generator-only-0000000', SMTP_URL: 'smtp://localhost:1025', EMAIL_FROM: 'generator',
  AUTH_BREACHED_PASSWORD_CHECK: 'true',
});
export const auth = createAuth({ env, db: createDb(env.DATABASE_URL, 1).db, mailer: { send: async () => {} } });
