const MAX_SLEEP_MS = 24 * 60 * 60 * 1000; // 1 day

export function sleep(ms: number): Promise<void> {
  if (!Number.isInteger(ms) || ms < 0 || ms > MAX_SLEEP_MS) {
    throw new RangeError(
      `sleep: ms must be an integer between 0 and ${MAX_SLEEP_MS}, got ${ms}`,
    );
  }

  return new Promise((resolve) => setTimeout(resolve, ms));
}
