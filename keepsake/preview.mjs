import { createServer } from "node:http";
import { createGiftMiddleware } from "./local.mjs";

const port = Number(process.env.PORT || 4188);
const base = process.env.GIFT_PATH;
if (
  !/^\/[\w-]+$/.test(base) ||
  !process.env.GIFT_PASSWORD ||
  !process.env.GIFT_SECRET
) {
  throw new Error(
    "Set GIFT_PATH, GIFT_PASSWORD and GIFT_SECRET for the local preview",
  );
}

const gift = createGiftMiddleware(process.env);
const server = createServer((request, response) => {
  gift(request, response, () => {
    response.writeHead(404);
    response.end("Not found");
  });
});
server.listen(port, "127.0.0.1", () => {
  console.log(`Gift preview: http://localhost:${port}${base}`);
});
