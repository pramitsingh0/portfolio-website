import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("the development server serves the portfolio and the locked gift at separate paths", async () => {
  // Vite reads these settings while starting the server.
  process.env.GIFT_PATH = "/test-private-page";
  process.env.GIFT_PASSWORD = "test-password";
  process.env.GIFT_SECRET = "x".repeat(48);
  const server = await createServer({
    server: { host: "127.0.0.1", port: 0 },
    logLevel: "error",
  });
  try {
    await server.listen();
    const origin = "http://127.0.0.1:" + server.httpServer.address().port;
    const base = origin + process.env.GIFT_PATH;
    const home = await fetch(origin);
    assert.match(await home.text(), /src\/main\.tsx/);
    const locked = await fetch(base);
    assert.match(await locked.text(), /type="password"/);
    assert.equal((await fetch(base + "/photo/0")).status, 401);
    const login = await fetch(base + "/unlock", {
      method: "POST",
      redirect: "manual",
      headers: { Origin: origin },
      body: new URLSearchParams({ password: "test-password" }),
    });
    assert.equal(login.status, 303);
    assert.match(login.headers.get("set-cookie"), /HttpOnly/);
  } finally {
    await server.close();
  }
});
