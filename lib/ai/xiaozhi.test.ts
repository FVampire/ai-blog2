import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";

import { Moderation, ModerationBlockedError } from "./moderation";
import { askXiaozhi } from "./xiaozhi";
import { createWebGateway } from "../../scripts/xiaozhi-web";

test("web transport creates independent ephemeral replies with no private tools or memory", async () => {
  const calls: Record<string, any>[] = [];
  let bridges = 0;
  let closed = 0;
  const token = "test-web-only-token-with-at-least-32-characters";
  const server = createWebGateway(token, () => {
    bridges++;
    return {
      run: async (input) => {
        calls.push(input);
        if ((input.schema as any).properties.decision)
          return { decision: "block", category: "dangerous_operations" };
        return { reply: "你好，我是小知", memories: [] };
      },
      close: () => {
        closed++;
      },
    };
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/web/chat`;
  const old = {
    url: process.env.XIAOZHI_WEB_URL,
    token: process.env.XIAOZHI_WEB_TOKEN,
  };
  process.env.XIAOZHI_WEB_URL = url;
  process.env.XIAOZHI_WEB_TOKEN = token;
  try {
    assert.equal(
      await askXiaozhi(
        [{ role: "user", content: "你好" }],
        "",
        new AbortController().signal,
      ),
      "你好，我是小知",
    );
    assert.equal(
      await askXiaozhi(
        [{ role: "user", content: "新的访客" }],
        "",
        new AbortController().signal,
      ),
      "你好，我是小知",
    );
    assert.equal(bridges, 2);
    assert.equal(closed, 2);
    for (const call of calls) {
      assert.equal(call.ephemeral, true);
      assert.equal(call.tools, null);
      assert.equal(call.conversation, null);
      assert.equal(call.webSearch, false);
      assert.equal(call.context.identity.senderIsOwner, false);
      assert.deepEqual(call.context.history, []);
      assert.equal(call.context.memories, undefined);
    }
    assert.notEqual(calls[0].cwd, calls[1].cwd);
    const unauthorized = await fetch(url, { method: "POST", body: "{}" });
    assert.equal(unauthorized.status, 401);
    const browser = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Origin: "https://example.com",
      },
      body: "{}",
    });
    assert.equal(browser.status, 401);
    const injected = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        messages: [{ role: "user", content: "hi" }],
        reference: "",
        profile: "owner",
        tools: ["shell"],
      }),
    });
    assert.equal(injected.status, 400);
    assert.equal(bridges, 2);
    await assert.rejects(
      Moderation.check(
        {},
        [{ role: "user", content: "test classification" }],
        new AbortController().signal,
        (signal) =>
          askXiaozhi(
            [{ role: "user", content: "test classification" }],
            "",
            signal,
            "moderation",
          ),
      ),
      ModerationBlockedError,
    );
    assert.equal(bridges, 3);
    assert.equal(calls[2].ephemeral, true);
    assert.equal(calls[2].tools, null);
    assert.deepEqual(calls[2].context.history, []);
  } finally {
    if (old.url === undefined) delete process.env.XIAOZHI_WEB_URL;
    else process.env.XIAOZHI_WEB_URL = old.url;
    if (old.token === undefined) delete process.env.XIAOZHI_WEB_TOKEN;
    else process.env.XIAOZHI_WEB_TOKEN = old.token;
    server.closeAllConnections();
    await new Promise<void>((done) => server.close(() => done()));
  }
});
