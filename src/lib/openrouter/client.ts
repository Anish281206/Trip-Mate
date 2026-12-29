import { getServerEnv } from "@/lib/env";

export interface ORToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

export type ORMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ORToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export interface StreamRoundResult {
  content: string;
  toolCalls: ORToolCall[];
  finishReason: string | null;
}

export class OpenRouterError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "OpenRouterError";
    this.status = status;
  }
}

/**
 * Removes <think>...</think> reasoning blocks that some models emit inline,
 * working incrementally across streamed chunk boundaries.
 */
export class ThinkFilter {
  private buffer = "";
  private inThink = false;

  push(chunk: string): string {
    this.buffer += chunk;
    let output = "";

    while (this.buffer.length > 0) {
      if (this.inThink) {
        const end = this.buffer.indexOf("</think>");
        if (end === -1) {
          // Keep a tail in case the closing tag is split across chunks
          this.buffer = this.buffer.slice(-7);
          return output;
        }
        this.buffer = this.buffer.slice(end + 8);
        this.inThink = false;
      } else {
        const start = this.buffer.indexOf("<think>");
        if (start === -1) {
          // Hold back a possible partial "<think" at the end
          const lt = this.buffer.lastIndexOf("<");
          if (lt !== -1 && "<think>".startsWith(this.buffer.slice(lt))) {
            output += this.buffer.slice(0, lt);
            this.buffer = this.buffer.slice(lt);
            return output;
          }
          output += this.buffer;
          this.buffer = "";
          return output;
        }
        output += this.buffer.slice(0, start);
        this.buffer = this.buffer.slice(start + 7);
        this.inThink = true;
      }
    }
    return output;
  }

  flush(): string {
    const rest = this.inThink ? "" : this.buffer;
    this.buffer = "";
    return rest;
  }
}

function friendlyOpenRouterError(status: number, raw: string): string {
  const lower = raw.toLowerCase();
  if (status === 401) return "The AI service rejected the API key. Check OPENROUTER_API_KEY.";
  if (status === 402) return "The AI service account has insufficient credits.";
  if (status === 429)
    return "The free AI model is busy or rate-limited right now. Please wait a minute and try again.";
  if (lower.includes("tool use") || lower.includes("tools"))
    return "The selected AI model does not support tool calling. Choose a tool-capable model in OPENROUTER_MODEL.";
  if (status === 404) return `AI model not available: ${raw}`;
  return `AI service error (${status}): ${raw.slice(0, 300)}`;
}

/**
 * Runs one streamed chat-completion round. Text tokens are forwarded via
 * onToken as they arrive; tool calls are accumulated and returned.
 */
export async function streamChatRound(options: {
  messages: ORMessage[];
  tools: readonly unknown[];
  onToken: (text: string) => void;
  signal?: AbortSignal;
  toolChoice?: "auto" | "none";
}): Promise<StreamRoundResult> {
  const env = getServerEnv();
  if (!env.OPENROUTER_API_KEY) {
    throw new OpenRouterError("OPENROUTER_API_KEY is missing in the server environment.", 503);
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": env.NEXT_PUBLIC_SITE_URL,
      "X-Title": "Tripmate",
    },
    body: JSON.stringify({
      model: env.OPENROUTER_MODEL,
      messages: options.messages,
      tools: options.tools,
      tool_choice: options.toolChoice ?? "auto",
      stream: true,
      temperature: 0.4,
      max_tokens: 6000,
    }),
    signal: options.signal,
  });

  if (!response.ok || !response.body) {
    let raw = "";
    try {
      const json = (await response.json()) as { error?: { message?: string } };
      raw = json.error?.message ?? JSON.stringify(json);
    } catch {
      raw = response.statusText;
    }
    throw new OpenRouterError(friendlyOpenRouterError(response.status, raw), response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const thinkFilter = new ThinkFilter();
  let buffer = "";
  let content = "";
  let finishReason: string | null = null;
  const toolAcc = new Map<number, ORToolCall>();

  const emit = (text: string) => {
    if (!text) return;
    content += text;
    options.onToken(text);
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIdx: number;
    while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newlineIdx).trim();
      buffer = buffer.slice(newlineIdx + 1);

      if (!line || line.startsWith(":")) continue; // keep-alive comments
      if (!line.startsWith("data:")) continue;

      const data = line.slice(5).trim();
      if (data === "[DONE]") continue;

      let chunk: {
        error?: { message?: string; code?: number };
        choices?: Array<{
          delta?: {
            content?: string | null;
            tool_calls?: Array<{
              index?: number;
              id?: string;
              function?: { name?: string; arguments?: string };
            }>;
          };
          finish_reason?: string | null;
        }>;
      };
      try {
        chunk = JSON.parse(data);
      } catch {
        continue;
      }

      if (chunk.error) {
        throw new OpenRouterError(
          friendlyOpenRouterError(chunk.error.code ?? 500, chunk.error.message ?? "Stream error"),
          chunk.error.code ?? 500
        );
      }

      const choice = chunk.choices?.[0];
      if (!choice) continue;

      if (choice.delta?.content) {
        emit(thinkFilter.push(choice.delta.content));
      }

      for (const tc of choice.delta?.tool_calls ?? []) {
        const idx = tc.index ?? 0;
        const existing = toolAcc.get(idx) ?? {
          id: tc.id ?? `call_${idx}_${Date.now()}`,
          type: "function" as const,
          function: { name: "", arguments: "" },
        };
        if (tc.id) existing.id = tc.id;
        if (tc.function?.name) existing.function.name += tc.function.name;
        if (tc.function?.arguments) existing.function.arguments += tc.function.arguments;
        toolAcc.set(idx, existing);
      }

      if (choice.finish_reason) finishReason = choice.finish_reason;
    }
  }

  emit(thinkFilter.flush());

  return {
    content,
    toolCalls: Array.from(toolAcc.values()).filter((t) => t.function.name),
    finishReason,
  };
}
