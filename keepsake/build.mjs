import { access, mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";

// These server entry points contain the private route and stay outside dist.
const directory = "keepsake-functions.local";
const base = process.env.GIFT_PATH;
const names = ["gift", "unlock"];
await mkdir(directory, { recursive: true });

if (!base) {
  for (const name of names) {
    await unlink(join(directory, name + ".mjs")).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
} else {
  if (!/^\/[a-zA-Z0-9_-]+$/.test(base)) {
    throw new Error(
      "GIFT_PATH must be a single URL path segment beginning with /",
    );
  }
  await access("keepsake-private.local/letter.txt");
  await access("keepsake-private.local/album.json");

  const routes = [
    {
      path: [base, base + "/*"],
      excludedPath: base + "/unlock",
      method: ["GET", "HEAD"],
    },
    {
      path: base + "/unlock",
      method: "POST",
      rateLimit: {
        windowLimit: 8,
        windowSize: 60,
        aggregateBy: ["ip", "domain"],
      },
    },
  ];
  for (const [index, name] of names.entries()) {
    const source = `import { handleGift } from "../keepsake/server.mjs";
export const config = ${JSON.stringify(routes[index])};
export default function (request) {
  return handleGift(request, {
    base: ${JSON.stringify(base)},
    password: process.env.GIFT_PASSWORD,
    secret: process.env.GIFT_SECRET,
    contentDir: "keepsake-private.local",
  });
}
`;
    await writeFile(join(directory, name + ".mjs"), source);
  }
}
