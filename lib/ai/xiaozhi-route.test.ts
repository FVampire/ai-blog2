import { NextRequest } from "next/server";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import test from "node:test";

import { AIUsage } from "./limits";
import { readChatEvents } from "./protocol";
import { POST } from "../../app/api/ai/chat/route";
import { GET } from "../../app/api/ai/config/route";
import { createWebGateway } from "../../scripts/xiaozhi-web";
import { PostRepository } from "../repositories/PostRepository";
import { SettingsRepository } from "../repositories/SettingsRepository";

test("website route uses Xiaozhi for moderation and answers without legacy credentials", async () => {
  const calls: Record<string, any>[] = [];
  let block = false;
  const token = "fixture-web-token-at-least-32-characters";
  const server = createWebGateway(token, () => ({
    run: async (input) => {
      calls.push(input);
      return (input.schema as any).properties.decision
        ? {
            decision: block ? "block" : "allow",
            category: block ? "dangerous_operations" : "none",
          }
        : { reply: "文章资料已收到。" };
    },
    close() {},
  }));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const previous = {
    url: process.env.XIAOZHI_WEB_URL,
    token: process.env.XIAOZHI_WEB_TOKEN,
    settings: SettingsRepository.getAISettings,
    post: PostRepository.getPostById,
    reserve: AIUsage.reserve,
  };
  process.env.XIAOZHI_WEB_URL = `http://127.0.0.1:${(server.address() as { port: number }).port}/web/chat`;
  process.env.XIAOZHI_WEB_TOKEN = token;
  SettingsRepository.getAISettings = async () => ({
    ai_enabled: true,
    ai_assistant_enabled: true,
  });
  PostRepository.getPostById = async () =>
    ({
      id: 1,
      slug: "public-post",
      title: "公开文章",
      content: "公开资料",
      status: "published",
    }) as any;
  AIUsage.reserve = async () => {};
  const request = () =>
    new NextRequest("http://localhost/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({
        requestId: randomUUID(),
        messageId: randomUUID(),
        messages: [{ role: "user", content: "总结这篇文章" }],
        mode: "article",
        articleId: 1,
      }),
    });
  try {
    const config = JSON.stringify(
      await (
        await GET(new NextRequest("http://localhost/api/ai/config"))
      ).json(),
    );
    assert.match(config, /小知/);
    assert.doesNotMatch(config, /fixture-web-token|XIAOZHI_WEB_TOKEN|17863/);
    const response = await POST(request());
    const events: any[] = [];
    await readChatEvents(response.body!, (event) => events.push(event));
    assert.ok(events.some((e) => e.type === "done"));
    assert.equal(calls.length, 2);
    assert.equal(calls[1].context.publicArticles.includes("公开资料"), true);
    assert.equal(calls[1].context.identity.senderIsOwner, false);
    assert.ok(
      events.some(
        (e) =>
          e.type === "sources" && e.sources[0]?.url === "/posts/public-post",
      ),
    );
    block = true;
    const blocked = await POST(request());
    assert.match(await blocked.text(), /"type":"error"/);
    assert.equal(
      calls.length,
      3,
      "blocked requests never reach the answering thread",
    );
  } finally {
    SettingsRepository.getAISettings = previous.settings;
    PostRepository.getPostById = previous.post;
    AIUsage.reserve = previous.reserve;
    if (previous.url === undefined) delete process.env.XIAOZHI_WEB_URL;
    else process.env.XIAOZHI_WEB_URL = previous.url;
    if (previous.token === undefined) delete process.env.XIAOZHI_WEB_TOKEN;
    else process.env.XIAOZHI_WEB_TOKEN = previous.token;
    server.closeAllConnections();
    await new Promise<void>((done) => server.close(() => done()));
  }
});
