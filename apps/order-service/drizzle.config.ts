import { resolve } from 'node:path';
import { defineConfig } from 'drizzle-kit';

try {
  process.loadEnvFile(resolve(process.cwd(), '../../.env'));
} catch {
  // no .env: rely on the environment (CI)
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.ORDER_DATABASE_URL ?? '' },
});
