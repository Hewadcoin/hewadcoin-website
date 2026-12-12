export function createSlidingWindowLimiter(
  maxRequests = 12,
  windowMs = 60_000,
  maxEntries = 10_000,
) {
  const requests = new Map<string, number[]>();
  let lastSweep = 0;

  return function limited(key: string, now = Date.now()): boolean {
    if (now - lastSweep >= windowMs) {
      for (const [storedKey, timestamps] of requests) {
        const recent = timestamps.filter((timestamp) => now >= timestamp && now - timestamp < windowMs);
        if (recent.length) requests.set(storedKey, recent);
        else requests.delete(storedKey);
      }
      lastSweep = now;
    }

    const recent = (requests.get(key) ?? []).filter(
      (timestamp) => now >= timestamp && now - timestamp < windowMs,
    );
    if (recent.length >= maxRequests) {
      requests.set(key, recent);
      return false;
    }

    recent.push(now);
    requests.delete(key);
    requests.set(key, recent);

    while (requests.size > maxEntries) {
      const oldest = requests.keys().next().value;
      if (oldest === undefined) break;
      requests.delete(oldest);
    }
    return true;
  };
}
