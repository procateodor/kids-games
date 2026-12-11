import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const journal = JSON.parse(readFileSync(new URL('./src/db/migrations/meta/_journal.json', import.meta.url), 'utf8')) as { entries: { when: number }[] };

// Integration tests against a real PostgreSQL (DATABASE_URL), as CI runs them with a service container (doc 16 §11).
export default defineConfig({
  define: { __MIGRATION_WHEN__: String(Math.max(...journal.entries.map((e) => e.when))) },
  test: { environment: 'node', include: ['test/integration/**/*.test.ts'], fileParallelism: false, testTimeout: 60_000 },
});
