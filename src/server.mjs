// A deliberately buggy checkout service — the autodev fixture.
import { createServer } from "node:http";

/** Process a checkout. BUG: reads the first line item without checking the cart is non-empty. */
export function handleCheckout(cart) {
  const first = cart.items[0];
  const total = cart.items.reduce((sum, item) => sum + item.price, 0);
  return { ok: true, firstSku: first.sku, itemCount: cart.items.length, total };
}

export const server = createServer((req, res) => {
  if (req.method === "POST" && req.url === "/checkout") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const receipt = handleCheckout(JSON.parse(body || "{}"));
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(receipt));
      } catch {
        res.writeHead(500, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "internal" }));
      }
    });
    return;
  }
  res.writeHead(404);
  res.end();
});

if (process.argv[1] === new URL(import.meta.url).pathname) {
  server.listen(3000, () => console.log("listening on :3000"));
}
