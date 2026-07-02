// A deliberately buggy checkout service — the autodev fixture.
import { createServer } from "node:http";

/** Thrown by handleCheckout when the cart has no line items; mapped to HTTP 400 cart_empty. */
export class EmptyCartError extends Error {
  constructor() {
    super("cart_empty");
    this.name = "EmptyCartError";
  }
}

/** Process a checkout. Rejects an empty/missing cart with EmptyCartError; otherwise returns a receipt. */
export function handleCheckout(cart) {
  if (!Array.isArray(cart.items) || cart.items.length === 0) {
    throw new EmptyCartError();
  }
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
      } catch (err) {
        if (err instanceof EmptyCartError) {
          res.writeHead(400, { "content-type": "application/json" });
          res.end(JSON.stringify({ error: "cart_empty" }));
          return;
        }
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
