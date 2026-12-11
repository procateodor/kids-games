import { defineConfig } from 'drizzle-kit';

// `npm run db:generate -w @poiana/api` writes a migration from src/db/schema.ts; migrations are committed SQL (doc 15 §1).
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  dbCredentials: { url: process.env.DATABASE_URL ?? 'postgres://localhost/unused' },
});
