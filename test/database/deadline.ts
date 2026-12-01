/**
 * Runs `work` and fails when it takes longer than `ms`. For global setups:
 * Vitest has no timeout for them, and when one never settles and nothing else
 * keeps the process alive, the run ends with exit code 0 and no test run. The
 * timer keeps the process alive until the work fails loudly.
 */
export async function withDeadline<T>(
  what: string,
  ms: number,
  work: () => Promise<T>,
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`${what} did not finish in ${ms / 1000} s`)),
      ms,
    );
  });
  try {
    return await Promise.race([work(), expired]);
  } finally {
    clearTimeout(timer);
  }
}
