import { defineConfig } from 'vitest/config';
import unit from './vitest.config.js';

// Same setup as the unit tests; only the files change.
export default defineConfig({
  ...unit,
  test: { ...unit.test, include: ['**/*.e2e-spec.ts'] },
});
