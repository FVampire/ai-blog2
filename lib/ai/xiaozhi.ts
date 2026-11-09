import { z } from "zod";

/** This is a dedicated, stateless web gateway, never the owner's /rpc endpoint. */
export function xiaozhiConfigured() {
  return !!process.env.XIAOZHI_WEB_URL && !!process.env.XIAOZHI_WEB_TOKEN;
}

export async function askXiaozhi(
  messages: { role: "user" | "assistant"; content: string }[],
  reference: string,
  signal: AbortSignal,
  purpose: "chat" | "moderation" = "chat",
) {
  const url = new URL(process.env.XIAOZHI_WEB_URL!);
  if (
    !/^https?:$/.test(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/web/chat"
  )
    throw new Error("Invalid Xiaozhi web gateway");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.XIAOZHI_WEB_TOKEN}`,
    },
    body: JSON.stringify({ messages, reference, purpose }),
    signal,
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) throw new Error("Xiaozhi gateway unavailable");
  // Bound even a misconfigured upstream; never expose upstream diagnostics.
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Empty Xiaozhi reply");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      const value = chunk.value;
      size += value.length;
      if (size > 256000) throw new Error("Xiaozhi reply too large");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return z
    .object({ reply: z.string().trim().min(1).max(64000) })
    .strict()
    .parse(JSON.parse(Buffer.concat(chunks).toString("utf8"))).reply;
}
