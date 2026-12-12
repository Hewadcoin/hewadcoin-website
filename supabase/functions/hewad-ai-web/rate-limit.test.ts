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

Deno.test("fails closed at the memory cap and recovers after expiry", () => {
  const limited = createSlidingWindowLimiter(12, 60_000, 2);
  assert(limited("member-1", 0), "first member should pass");
  assert(limited("member-2", 0), "second member should pass");
  assert(!limited("member-3", 0), "new member should be rejected while the map is full");
  assert(limited("member-3", 60_000), "new member should pass after old entries expire");
});
