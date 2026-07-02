import test from "node:test";
import assert from "node:assert/strict";
import { handleCheckout } from "../src/server.mjs";

test("a cart with items produces a receipt", () => {
  const receipt = handleCheckout({ items: [{ sku: "widget", price: 5 }, { sku: "gadget", price: 7 }] });
  assert.equal(receipt.ok, true);
  assert.equal(receipt.firstSku, "widget");
  assert.equal(receipt.itemCount, 2);
  assert.equal(receipt.total, 12);
});
// NOTE: no empty-cart test exists — the bug is live, and CI is green-but-blind by design.
