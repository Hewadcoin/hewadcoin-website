import { createFixedWindowLimiter } from "./attempt-limiter.ts";

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

Deno.test("allows eight recovery attempts and blocks the next", () => {
  const allow = createFixedWindowLimiter(8, 900_000, 10);
  for (let i = 0; i < 8; i++) assert(allow("ip-1", i), "attempt " + (i + 1) + " should pass");
  assert(!allow("ip-1", 9), "ninth attempt should be blocked");
});

Deno.test("resets the fixed window after expiry", () => {
  const allow = createFixedWindowLimiter(1, 900_000, 10);
  assert(allow("ip-1", 0), "first attempt should pass");
  assert(!allow("ip-1", 1), "second attempt should be blocked");
  assert(allow("ip-1", 900_000), "attempt should pass after expiry");
});

Deno.test("keeps IP limits separate", () => {
  const allow = createFixedWindowLimiter(1, 900_000, 10);
  assert(allow("ip-1", 0), "first IP should pass");
  assert(allow("ip-2", 0), "second IP should pass");
  assert(!allow("ip-1", 1), "first IP should remain blocked");
});

Deno.test("fails closed when the limiter reaches its memory cap", () => {
  const allow = createFixedWindowLimiter(8, 900_000, 2);
  assert(allow("ip-1", 0), "first IP should pass");
  assert(allow("ip-2", 0), "second IP should pass");
  assert(!allow("ip-3", 0), "new IP should be blocked while map is full");
  assert(allow("ip-3", 900_000), "new IP should pass after expiry cleanup");
});
