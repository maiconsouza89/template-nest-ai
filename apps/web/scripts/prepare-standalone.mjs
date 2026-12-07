import { cp } from 'node:fs/promises';

// The `prepare:standalone` script: after `next build`, copies into the
// standalone output the files its server serves but the build leaves out,
// `.next/static` and `public`. The same copies as apps/web/Dockerfile, so
// the e2e tests run the server the image runs.
const root = new URL('../', import.meta.url);
const standalone = new URL('.next/standalone/apps/web/', root);

await cp(new URL('.next/static/', root), new URL('.next/static/', standalone), {
  recursive: true,
});
await cp(new URL('public/', root), new URL('public/', standalone), {
  recursive: true,
});
