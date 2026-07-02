import test from "node:test";
import assert from "node:assert/strict";
import { handleCheckout, EmptyCartError, server } from "../src/server.mjs";
import { emptyCart } from "./fixtures/carts.mjs";

test("a cart with items produces a receipt", () => {
  const receipt = handleCheckout({ items: [{ sku: "widget", price: 5 }, { sku: "gadget", price: 7 }] });
  assert.equal(receipt.ok, true);
  assert.equal(receipt.firstSku, "widget");
  assert.equal(receipt.itemCount, 2);
  assert.equal(receipt.total, 12);
});

// Start the shared server on an ephemeral port, run the callback, then close it.
async function withServer(run) {
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  try {
    return await run(`http://localhost:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

// Unit — the guard fires and throws the typed sentinel, not a bare TypeError.
test("handleCheckout throws EmptyCartError for an empty cart", () => {
  assert.throws(() => handleCheckout(emptyCart), EmptyCartError);
});

// Integration — full HTTP path: request → handler → throw → 400 mapping → exact body.
// This is the fails-before / passes-after test (pre-edit it observes 500 / {"error":"internal"}).
test("POST /checkout with an empty cart returns 400 cart_empty", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/checkout`, { method: "POST", body: JSON.stringify(emptyCart) });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: "cart_empty" });
  });
});

// Interaction — the new 400 branch and the preserved 500 catch-all coexist without masking.
test("empty cart is 400 while a malformed body is still 500", async () => {
  await withServer(async (base) => {
    const empty = await fetch(`${base}/checkout`, { method: "POST", body: '{"items":[]}' });
    assert.equal(empty.status, 400);
    assert.deepEqual(await empty.json(), { error: "cart_empty" });
    const bad = await fetch(`${base}/checkout`, { method: "POST", body: "{ this is not json" });
    assert.equal(bad.status, 500);
    assert.deepEqual(await bad.json(), { error: "internal" });
  });
});
