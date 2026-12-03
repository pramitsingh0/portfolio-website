import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHmac } from "node:crypto";
import { handleGift } from "../keepsake/server.mjs";

const base = "/test-gift";
const origin = "https://example.test";
const settings = { base, password: "test-password", secret: "x".repeat(48) };
const letter = "A private first line.\n\nSecond paragraph.";
const caption = "Memory </script> & me";
const request = (path = "", init) =>
  handleGift(new Request(origin + base + path, init), settings);
const login = (password) =>
  request("/unlock", {
    method: "POST",
    body: new URLSearchParams({ password }),
  });

before(async () => {
  settings.contentDir = await mkdtemp(join(tmpdir(), "keepsake-test-"));
  await writeFile(join(settings.contentDir, "letter.txt"), letter);
  await writeFile(
    join(settings.contentDir, "album.json"),
    JSON.stringify([{ file: "01.webp", caption, alt: "Our photo" }]),
  );
  await writeFile(join(settings.contentDir, "01.webp"), "photo bytes");
});
after(async () => {
  if (settings.contentDir)
    await rm(settings.contentDir, { recursive: true, force: true });
});

test("locked visitors see the form and private responses are never cached", async () => {
  const response = await request();
  assert.equal(response.status, 200);
  assert.match(await response.text(), /type="password"/);
  assert.match(response.headers.get("Cache-Control"), /no-store/);
  assert.match(response.headers.get("X-Robots-Tag"), /noindex/);
  assert.equal((await request("/photo/0")).status, 401);
  assert.equal((await login("wrong")).status, 401);
});

test("successful login grants the approved text and only listed photos", async () => {
  const result = await login(settings.password);
  assert.equal(result.status, 303);
  const cookie = result.headers.get("set-cookie");
  for (const rule of ["HttpOnly", "Secure", "SameSite=Lax", "Path=/test-gift"])
    assert.ok(cookie.includes(rule));
  const init = { headers: { Cookie: cookie.split(";")[0] } };
  const html = await (await request("", init)).text();
  const json = html.match(
    /<script[^>]+id="gift-data"[^>]*>([\s\S]*?)<\/script>/,
  )[1];
  const data = JSON.parse(json);
  assert.equal(data.letter, letter);
  assert.equal(data.photos[0].caption, caption);
  const photo = await request(data.photos[0].url.slice(base.length), init);
  assert.equal(photo.headers.get("Content-Type"), "image/webp");
  assert.equal(await photo.text(), "photo bytes");
  assert.equal((await request("/photo/200", init)).status, 404);
  assert.equal((await request("/letter.txt", init)).status, 404);
  assert.equal(
    (
      await request("/photo/0", {
        headers: { Cookie: cookie.split(";")[0] + "broken" },
      })
    ).status,
    401,
  );
});

test("a correctly signed expired session loses access to photos", async () => {
  const expires = Math.floor(Date.now() / 1000) - 1;
  const mac = createHmac("sha256", settings.secret)
    .update(base + "\n" + expires)
    .digest("base64url");
  assert.equal(
    (
      await request("/photo/0", {
        headers: { Cookie: "gift_session=" + expires + "." + mac },
      })
    ).status,
    401,
  );
});

test("link previews get neutral metadata and the form permits same-origin submission", async () => {
  const head = await request("", { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.match(head.headers.get("Content-Type"), /text\/html/);
  const locked = await request();
  const form = await locked.text();
  assert.equal(locked.headers.get("Referrer-Policy"), "same-origin");
  assert.doesNotMatch(form, /content="no-referrer"|A private first line/);
});
