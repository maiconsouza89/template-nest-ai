import { expect, test } from '@playwright/test';

// Temporary: proves that one failing shard fails `CI passed` (CA-03 of the
// spec 008). This branch is never merged.
test('CA-03 a test that always fails', () => {
  expect(1).toBe(2);
});
