// Runs once when the server starts, not in `next build`.
export async function register() {
  // Written as a positive check, so the bundler drops the block, and its
  // Node.js APIs, from the build for the Edge runtime.
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { loadEnv } = await import('./lib/env');
    try {
      loadEnv();
    } catch (error) {
      // An error thrown here is only logged, and the server goes on
      // answering 500: exit, so an invalid environment stops the boot.
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    }
  }
}
