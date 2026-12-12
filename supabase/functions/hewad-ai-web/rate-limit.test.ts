import { createSlidingWindowLimiter } from "./rate-limit.ts";

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

Deno.test("allows the configured number of requests and blocks the next", () => {
  const limited = createSlidingWindowLimiter(2, 1_000, 10);
  assert(limited("member-1", 0), "first request should pass");
  assert(limited("member-1", 1), "second request should pass");
  assert(!limited("member-1", 2), "third request should be rate-limited");
});

Deno.test("expires requests outside the sliding window", () => {
  const limited = createSlidingWindowLimiter(2, 1_000, 10);
  assert(limited("member-1", 0), "first request should pass");
  assert(limited("member-1", 1), "second request should pass");
  assert(limited("member-1", 1_001), "expired requests should no longer count");
});

Deno.test("keeps different members' limits separate", () => {
  const limited = createSlidingWindowLimiter(1, 1_000, 10);
  assert(limited("member-1", 0), "first member should pass");
  assert(limited("member-2", 0), "second member should pass");
  assert(!limited("member-1", 1), "first member should remain limited");
});

Deno.test("bounds the number of retained member entries", () => {
  const limited = createSlidingWindowLimiter(12, 60_000, 2);
  assert(limited("member-1", 0), "first member should pass");
  assert(limited("member-2", 0), "second member should pass");
  assert(limited("member-3", 0), "third member should pass after oldest eviction");
  assert(limited("member-1", 0), "evicted oldest member should no longer occupy memory");
});
