export function createSlidingWindowLimiter(
  maxRequests = 12,
  windowMs = 60_000,
  maxEntries = 10_000,
) {
  const requests = new Map<string, number[]>();
  let lastSweep = 0;

  function sweep(now: number): void {
    for (const [storedKey, timestamps] of requests) {
      const recent = timestamps.filter((timestamp) => now >= timestamp && now - timestamp < windowMs);
      if (recent.length) requests.set(storedKey, recent);
      else requests.delete(storedKey);
    }
    lastSweep = now;
  }

  return function limited(key: string, now = Date.now()): boolean {
    if (now - lastSweep >= windowMs || (!requests.has(key) && requests.size >= maxEntries)) {
      sweep(now);
    }

    const recent = (requests.get(key) ?? []).filter(
      (timestamp) => now >= timestamp && now - timestamp < windowMs,
    );
    if (recent.length >= maxRequests) {
      requests.set(key, recent);
      return false;
    }

    if (!requests.has(key) && requests.size >= maxEntries) return false;

    recent.push(now);
    requests.set(key, recent);
    return true;
  };
}
