import { createServer } from "node:http";
import { Readable } from "node:stream";
import { handleGift } from "./server.mjs";

const port = Number(process.env.PORT || 4188);
const config = {
  base: process.env.GIFT_PATH,
  password: process.env.GIFT_PASSWORD,
  secret: process.env.GIFT_SECRET,
  contentDir: "keepsake-private.local",
};
if (!/^\/[\w-]+$/.test(config.base) || !config.password || !config.secret) {
  throw new Error(
    "Set GIFT_PATH, GIFT_PASSWORD and GIFT_SECRET for the local preview",
  );
}
let windowEnd = 0;
let attempts = 0;
const server = createServer(async (incoming, outgoing) => {
  try {
    const host = incoming.headers.host;
    if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(host)) {
      outgoing.writeHead(400);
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
});
server.listen(port, "127.0.0.1", () => {
  console.log(`Gift preview: http://localhost:${port}${config.base}`);
});
