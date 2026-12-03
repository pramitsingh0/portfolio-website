import { Readable } from "node:stream";
import { handleGift } from "./server.mjs";

export function createGiftMiddleware(env) {
  const config = {
    base: env.GIFT_PATH,
    password: env.GIFT_PASSWORD,
    secret: env.GIFT_SECRET,
    contentDir: "keepsake-private.local",
  };
  let windowEnd = 0;
  let attempts = 0;
  return async (incoming, outgoing, next) => {
    const path = incoming.url.split("?", 1)[0];
    if (path !== config.base && !path.startsWith(config.base + "/"))
      return next();
    try {
      const host = incoming.headers.host ?? "";
      const peer = incoming.socket.remoteAddress;
      if (
        !/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host) ||
        !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(peer)
      ) {
        outgoing.writeHead(403);
        return outgoing.end("Use the local preview address.");
      }
      const url = new URL(incoming.url, `http://${host}`);
      if (
        url.pathname === config.base + "/unlock" &&
        incoming.method === "POST"
      ) {
        if (Date.now() >= windowEnd) {
          windowEnd = Date.now() + 60_000;
          attempts = 0;
        }
        if (++attempts > 8) {
          outgoing.writeHead(429, {
            "Retry-After": "60",
            "Cache-Control": "no-store",
          });
          return outgoing.end("Please try again in a minute.");
        }
      }
      const request = new Request(url, {
        method: incoming.method,
        headers: incoming.headers,
        ...(incoming.method === "POST" && {
          body: Readable.toWeb(incoming),
          duplex: "half",
        }),
      });
      const response = await handleGift(request, config);
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(Buffer.from(await response.arrayBuffer()));
    } catch {
      if (!outgoing.headersSent)
        outgoing.writeHead(500, { "Cache-Control": "no-store" });
      outgoing.end("The page could not be loaded.");
    }
  };
}
