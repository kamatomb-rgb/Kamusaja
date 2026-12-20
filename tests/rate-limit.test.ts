import { test } from "node:test";
import assert from "node:assert/strict";
import { rateLimit, clientKey } from "../src/lib/rate-limit.ts";

test("membatasi setelah melewati kuota dan pulih setelah jendela berlalu", () => {
  const t0 = 1_000_000;
  for (let i = 0; i < 3; i++) assert.equal(rateLimit("a", 3, 1000, t0 + i).ok, true);
  const blocked = rateLimit("a", 3, 1000, t0 + 10);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfter >= 1);
  assert.equal(rateLimit("a", 3, 1000, t0 + 1500).ok, true);
});
test("kunci berbeda tidak saling memengaruhi", () => {
  assert.equal(rateLimit("x", 1, 1000, 5).ok, true);
  assert.equal(rateLimit("y", 1, 1000, 5).ok, true);
  assert.equal(rateLimit("x", 1, 1000, 6).ok, false);
});
test("clientKey memakai alamat pertama x-forwarded-for", () => {
  const h = new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" });
  assert.equal(clientKey(h), "1.2.3.4");
  assert.equal(clientKey(new Headers()), "local");
});
