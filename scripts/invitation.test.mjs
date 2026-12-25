import test from "node:test";
import assert from "node:assert/strict";
import { invitation, taggedLink } from "../app/tiktok-wrapped/lib/invitation.ts";
import worker from "../sites/tiktok/worker.mjs";

test("every real recap uses A and old C previews resolve to A", () => {
  for (const preview of [null, "a", "b", "c", "other"]) {
    assert.equal(invitation(false, preview).variant, "a");
    assert.equal(invitation(true, preview).variant, preview === "b" ? "b" : "a");
  }
});

test("production and demo links keep the same Adjust parent outside the tests", () => {
  for (const demo of [false, true]) {
    for (const placement of ["story", "share"]) {
      const link = new URL(invitation(demo, "c").link(placement));
      assert.equal(link.origin, "https://links.gobadger.app");
      assert.deepEqual(Object.fromEntries(link.searchParams), {
        adj_t: "27x29nzw",
        adj_label: "tiktok_wrapped",
        adj_fallback: "https://gobadger.app",
        adj_redirect_macos: "https://gobadger.app",
        adj_campaign: "tw27_other",
        adj_adgroup: demo ? "demo" : "other",
        adj_creative: placement,
      });
    }
  }
  assert.match(taggedLink("landing", "entry"), /tw27_other.*entry.*landing/);
});

test("old clients see a closed test and cannot add to its counters", async () => {
  const endpoint = "https://tiktok-wrapped.com/_tw/";
  const response = await worker.fetch(new Request(endpoint + "invite"), {});
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), { phase: "off" });
  for (const arm of ["a", "c"]) {
    const count = new Request(endpoint + "count", { method: "POST", body: "ac." + arm + ".5994128.seen" });
    assert.equal((await worker.fetch(count, {})).status, 409);
  }
  assert.equal((await worker.fetch(new Request(endpoint + "results"), {})).status, 404);
});
