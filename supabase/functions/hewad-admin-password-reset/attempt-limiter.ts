export function createFixedWindowLimiter(
  maxAttempts = 8,
  windowMs = 900_000,
  maxEntries = 5_000,
) {
  const attempts = new Map<string, { count: number; resetAt: number }>();
  let lastSweep = 0;

  function sweep(now: number): void {
    for (const [key, entry] of attempts) {
      if (entry.resetAt <= now) attempts.delete(key);
    }
    lastSweep = now;
  }

  return function allow(key: string, now = Date.now()): boolean {
    if (now - lastSweep >= 60_000 || (!attempts.has(key) && attempts.size >= maxEntries)) {
      sweep(now);
    }

    const prior = attempts.get(key);
    if (prior && prior.resetAt > now && prior.count >= maxAttempts) return false;

    if (!prior || prior.resetAt <= now) {
      if (!attempts.has(key) && attempts.size >= maxEntries) return false;
      attempts.set(key, { count: 1, resetAt: now + windowMs });
    } else {
      attempts.set(key, { count: prior.count + 1, resetAt: prior.resetAt });
    }
    return true;
  };
}
