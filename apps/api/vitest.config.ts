import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const journal = JSON.parse(readFileSync(new URL('./src/db/migrations/meta/_journal.json', import.meta.url), 'utf8')) as { entries: { when: number }[] };

export default defineConfig({
  define: { __MIGRATION_WHEN__: String(Math.max(...journal.entries.map((e) => e.when))) },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'test/**/*.test.ts'], exclude: ['test/integration/**'], testTimeout: 20_000 },
});
