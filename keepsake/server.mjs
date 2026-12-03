import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const uiDir = join(process.cwd(), "keepsake/ui");
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'self'; img-src 'self'; script-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};

function respond(
  body,
  status = 200,
  type = "text/plain; charset=utf-8",
  extra = {},
) {
  return new Response(body, {
    status,
    headers: { ...headers, "Content-Type": type, ...extra },
  });
}

function sameText(a, b) {
  const hash = (text) => createHash("sha256").update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}

function signature(base, expires, secret) {
  return createHmac("sha256", secret)
    .update(base + "\n" + expires)
    .digest("base64url");
}

function hasSession(request, base, secret) {
  const token = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)gift_session=(\d{1,12})\.([\w-]{43})(?:;|$)/);
  return Boolean(
    token &&
    Number(token[1]) > Date.now() / 1000 &&
    sameText(token[2], signature(base, token[1], secret)),
  );
}

async function page(file, base, replacements = {}, status = 200) {
  const template = await readFile(join(uiDir, file), "utf8");
  const values = { BASE: base, ...replacements };
  return respond(
    template.replace(/\{\{(BASE|ERROR|DATA)\}\}/g, (_, key) => values[key]),
    status,
    "text/html; charset=utf-8",
  );
}

async function album(contentDir) {
  const photos = JSON.parse(
    await readFile(join(contentDir, "album.json"), "utf8"),
  );
  if (
    !Array.isArray(photos) ||
    !photos.every(
      (p) =>
        p &&
        typeof p.file === "string" &&
        /^[a-zA-Z0-9_-]+\.webp$/.test(p.file) &&
        typeof p.alt === "string" &&
        typeof p.caption === "string",
    )
  ) {
    throw new Error("Invalid album manifest");
  }
  return photos;
}

export async function handleGift(request, settings) {
  if (request.method === "HEAD") {
    const response = await handleGift(
      new Request(request, { method: "GET" }),
      settings,
    );
    return new Response(null, {
      status: response.status,
      headers: response.headers,
    });
  }
  const { base, password, secret, contentDir } = settings;
  const url = new URL(request.url);
  if (
    !/^\/[a-zA-Z0-9_-]+$/.test(base) ||
    !password ||
    !secret ||
    secret.length < 32 ||
    !contentDir
  )
    return respond("Unavailable", 503);
  if (url.pathname !== base && !url.pathname.startsWith(base + "/"))
    return respond("Not found", 404);
  const path = url.pathname.slice(base.length);
  try {
    if (request.method === "POST" && path === "/unlock") {
      const origin = request.headers.get("Origin");
      if (origin && origin !== url.origin) return respond("Forbidden", 403);
      if (
        !request.headers
          .get("content-type")
          ?.startsWith("application/x-www-form-urlencoded")
      )
        return respond("Unsupported form", 415);
      if (Number(request.headers.get("content-length")) > 4096)
        return respond("Form too large", 413);
      const input = await request.text();
      if (input.length > 4096) return respond("Form too large", 413);
      if (
        !sameText(new URLSearchParams(input).get("password") ?? "", password)
      ) {
        return await page(
          "locked.html",
          base,
          { ERROR: "That password didn’t match. Try again." },
          401,
        );
      }
      const expires = Math.floor(Date.now() / 1000) + 60 * 60 * 8;
      return respond(null, 303, "text/plain", {
        Location: base,
        "Set-Cookie":
          "gift_session=" +
          expires +
          "." +
          signature(base, expires, secret) +
          "; Path=" +
          base +
          "; HttpOnly; Secure; SameSite=Lax",
      });
    }
    if (request.method !== "GET") return respond("Method not allowed", 405);
    if (path === "/style.css")
      return respond(
        await readFile(join(uiDir, "style.css")),
        200,
        "text/css; charset=utf-8",
      );
    const home = path === "" || path === "/";
    if (!hasSession(request, base, secret)) {
      return home
        ? await page("locked.html", base, { ERROR: "" })
        : respond("Open the private page to unlock it.", 401);
    }
    if (path === "/album.js")
      return respond(
        await readFile(join(uiDir, "album.js")),
        200,
        "text/javascript; charset=utf-8",
      );
    if (home) {
      const [letter, photos] = await Promise.all([
        readFile(join(contentDir, "letter.txt"), "utf8"),
        album(contentDir),
      ]);
      const data = JSON.stringify({
        letter: letter.trimEnd(),
        photos: photos.map(({ caption, alt }, i) => ({
          caption,
          alt,
          url: base + "/photo/" + i,
        })),
      }).replaceAll("<", "\\u003c");
      return await page("gift.html", base, { DATA: data });
    }
    const photo = path.match(/^\/photo\/(0|[1-9]\d*)$/);
    if (photo) {
      const item = (await album(contentDir))[Number(photo[1])];
      if (item) {
        try {
          return respond(
            await readFile(join(contentDir, item.file)),
            200,
            "image/webp",
          );
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      }
    }
    return respond("Not found", 404);
  } catch {
    return respond("The gift could not load. Please try again later.", 503);
  }
}
