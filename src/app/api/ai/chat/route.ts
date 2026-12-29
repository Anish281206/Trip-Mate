import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { requireUser } from "@/lib/auth/requireUser";
import { checkAiRateLimit } from "@/lib/rate-limit/checkAiLimit";
import { chatRequestSchema } from "@/lib/validation/planner";
import { buildSystemPrompt } from "@/lib/openrouter/systemPrompt";
import {
  OpenRouterError,
  streamChatRound,
  type ORMessage,
} from "@/lib/openrouter/client";
import {
  TOOL_DEFINITIONS,
  TOOL_LABELS,
  createTurnContext,
  executeTool,
  type TurnContext,
} from "@/lib/openrouter/tools";
import type {
  AssistantMetadata,
  ChatStreamEvent,
  ToolActivity,
} from "@/types/chat";
import { formatCurrency } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAX_TOOL_ROUNDS = 6;
const MAX_TOOLS_PER_ROUND = 6;
const HISTORY_LIMIT = 20;

function buildMetadata(ctx: TurnContext, tools: ToolActivity[]): AssistantMetadata {
  return {
    images: ctx.images.slice(0, 6),
    flights: Array.from(ctx.flights.values()).slice(0, 6),
    hotels: Array.from(ctx.hotels.values()).slice(0, 6),
    places: Array.from(ctx.places.values()).slice(0, 10),
    destinations: Array.from(ctx.destinations.values()).slice(0, 8),
    itinerary: ctx.itinerary,
    tools,
    warnings: ctx.warnings.length ? Array.from(new Set(ctx.warnings)) : undefined,
    stale: ctx.stale || undefined,
  };
}

/** Compact recap of live data from earlier turns so follow-ups keep context. */
function summarizeMetadataForHistory(meta: AssistantMetadata | null | undefined): string {
  if (!meta) return "";
  const parts: string[] = [];
  if (meta.flights?.length) {
    parts.push(
      "Flights found: " +
        meta.flights
          .slice(0, 3)
          .map((f) => `${f.airline} ${f.origin}->${f.destination} ${formatCurrency(f.price, f.currency)} (checked ${f.priceCheckedAt})`)
          .join("; ")
    );
  }
  if (meta.hotels?.length) {
    parts.push(
      "Hotels found: " +
        meta.hotels
          .slice(0, 3)
          .map((h) => `${h.name} ${h.pricePerNight ? `${formatCurrency(h.pricePerNight, h.currency)}/night` : ""} (checked ${h.priceCheckedAt})`)
          .join("; ")
    );
  }
  if (meta.itinerary) parts.push(`Itinerary saved: "${meta.itinerary.title}"`);
  return parts.length
    ? `\n\n[Live data from this earlier reply — re-run tools for fresh prices: ${parts.join(" | ")}]`
    : "";
}

function jsonError(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: NextRequest) {
  // 1. Auth
  const auth = await requireUser();
  if (!auth.ok) return jsonError(auth.status, auth.error);
  const { supabase, user } = auth;

  // 2. Validate input
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid JSON body.");
  }
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, parsed.error.issues[0]?.message ?? "Invalid request.");
  }
  const { message } = parsed.data;

  // 3. Rate limit (fails closed)
  const limit = await checkAiRateLimit(user.id);
  if (!limit.allowed) {
    return jsonError(limit.resetAt ? 429 : 503, limit.error ?? "Rate limit exceeded.");
  }

  // 4. Resolve or create chat + load history in parallel when chatId exists
  let chatId = parsed.data.chatId ?? null;
  let chatTitle = "";
  let isNewChat = false;
  let historyRows: Array<{
    role: string;
    content: string;
    metadata: unknown;
    created_at: string;
  }> = [];

  if (chatId) {
    const [{ data: chat }, { data: rows }] = await Promise.all([
      supabase.from("chats").select("id, title").eq("id", chatId).maybeSingle(),
      supabase
        .from("messages")
        .select("role, content, metadata, created_at")
        .eq("chat_id", chatId)
        .in("role", ["user", "assistant"])
        .order("created_at", { ascending: false })
        .limit(HISTORY_LIMIT),
    ]);
    if (!chat) return jsonError(404, "Chat not found.");
    chatTitle = chat.title;
    historyRows = rows ?? [];
  } else {
    const title = message.replace(/\s+/g, " ").slice(0, 60) + (message.length > 60 ? "…" : "");
    const { data: chat, error } = await supabase
      .from("chats")
      .insert({ user_id: user.id, title })
      .select("id, title")
      .single();
    if (error || !chat) return jsonError(500, `Could not create chat: ${error?.message}`);
    chatId = chat.id as string;
    chatTitle = chat.title;
    isNewChat = true;
  }

  // 5. Store the new user message
  const { error: userMsgError } = await supabase.from("messages").insert({
    chat_id: chatId,
    user_id: user.id,
    role: "user",
    content: message,
  });
  if (userMsgError) return jsonError(500, `Could not save message: ${userMsgError.message}`);

  const env = getServerEnv();
  const orMessages: ORMessage[] = [
    {
      role: "system",
      content: buildSystemPrompt({
        today: new Date().toISOString().slice(0, 10),
        defaultOrigin: env.DEFAULT_ORIGIN_IATA,
        currency: env.DEFAULT_CURRENCY,
      }),
    },
    ...(historyRows ?? [])
      .reverse()
      .filter((m) => m.content?.trim())
      .map((m): ORMessage =>
        m.role === "assistant"
          ? {
              role: "assistant",
              content: m.content + summarizeMetadataForHistory(m.metadata as AssistantMetadata),
            }
          : { role: "user", content: m.content }
      ),
    { role: "user", content: message },
  ];

  const finalChatId = chatId;
  const ctx = createTurnContext(user.id, finalChatId, supabase);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: ChatStreamEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          closed = true;
        }
      };

      let fullContent = "";
      let needSeparator = false;
      const toolActivity: ToolActivity[] = [];
      let aborted = false;
      let failed = false;

      const onToken = (text: string) => {
        if (needSeparator && fullContent.trim()) {
          fullContent += "\n\n";
          send({ type: "token", text: "\n\n" });
        }
        needSeparator = false;
        fullContent += text;
        send({ type: "token", text });
      };

      send({ type: "chat", chatId: finalChatId, title: chatTitle });

      try {
        for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
          const isFinalRound = round === MAX_TOOL_ROUNDS;
          const result = await streamChatRound({
            messages: orMessages,
            tools: TOOL_DEFINITIONS,
            toolChoice: isFinalRound ? "none" : "auto",
            onToken,
            signal: request.signal,
          });

          if (result.toolCalls.length === 0 || isFinalRound) break;

          const calls = result.toolCalls.slice(0, MAX_TOOLS_PER_ROUND);
          orMessages.push({
            role: "assistant",
            content: result.content || null,
            tool_calls: calls,
          });

          // Announce all tool calls immediately, then run live searches in
          // parallel (3-4x faster!) before running save_itinerary if present.
          const activitiesById = new Map<string, ToolActivity>();
          for (const call of calls) {
            const activity: ToolActivity = {
              id: call.id,
              name: call.function.name,
              label: TOOL_LABELS[call.function.name] ?? call.function.name,
              status: "running",
            };
            toolActivity.push(activity);
            activitiesById.set(call.id, activity);
            send({
              type: "tool_start",
              id: activity.id,
              name: activity.name,
              label: activity.label,
            });
          }

          const resultsById = new Map<string, Awaited<ReturnType<typeof executeTool>>>();
          const searchCalls = calls.filter(
            (c) => c.function.name !== "save_itinerary"
          );
          const saveCalls = calls.filter(
            (c) => c.function.name === "save_itinerary"
          );

          await Promise.all(
            searchCalls.map(async (call) => {
              const exec = await executeTool(
                call.function.name,
                call.function.arguments,
                ctx
              );
              resultsById.set(call.id, exec);
              const activity = activitiesById.get(call.id)!;
              activity.status = exec.ok ? "done" : "error";
              activity.summary = exec.summary;
              send({
                type: "tool_end",
                id: call.id,
                name: call.function.name,
                ok: exec.ok,
                summary: exec.summary,
              });
            })
          );

          for (const call of saveCalls) {
            const exec = await executeTool(
              call.function.name,
              call.function.arguments,
              ctx
            );
            resultsById.set(call.id, exec);
            const activity = activitiesById.get(call.id)!;
            activity.status = exec.ok ? "done" : "error";
            activity.summary = exec.summary;
            send({
              type: "tool_end",
              id: call.id,
              name: call.function.name,
              ok: exec.ok,
              summary: exec.summary,
            });
            if (ctx.itinerary) {
              send({
                type: "itinerary_saved",
                id: ctx.itinerary.id,
                title: ctx.itinerary.title,
              });
            }
          }

          // Preserve exact tool_call order in the conversation transcript
          for (const call of calls) {
            const exec = resultsById.get(call.id);
            if (exec) {
              orMessages.push({
                role: "tool",
                tool_call_id: call.id,
                content: exec.content,
              });
            }
          }

          send({ type: "metadata", metadata: buildMetadata(ctx, toolActivity) });
          needSeparator = true;
        }
      } catch (error) {
        if (request.signal.aborted || (error instanceof Error && error.name === "AbortError")) {
          aborted = true;
        } else {
          failed = true;
          const msg =
            error instanceof OpenRouterError || error instanceof Error
              ? error.message
              : "The AI planner hit an unexpected error.";
          send({ type: "error", message: msg });
        }
      }

      if (!fullContent.trim() && !aborted && !failed) {
        const fallback =
          "I couldn't generate a response this time. Please try rephrasing your request.";
        fullContent = fallback;
        send({ type: "token", text: fallback });
      }

      // 6. Persist assistant reply (even partial ones) with verified live data
      let messageId: string | null = null;
      const metadata: AssistantMetadata = {
        ...buildMetadata(ctx, toolActivity),
        aborted: aborted || undefined,
      };

      if (fullContent.trim() || toolActivity.length > 0) {
        const { data: saved } = await supabase
          .from("messages")
          .insert({
            chat_id: finalChatId,
            user_id: user.id,
            role: "assistant",
            content: fullContent,
            metadata,
          })
          .select("id")
          .single();
        messageId = (saved?.id as string | undefined) ?? null;
      }

      await supabase
        .from("chats")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", finalChatId);

      send({ type: "metadata", metadata });
      send({ type: "done", messageId });
      closed = true;
      try {
        controller.close();
      } catch {
        // already closed
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
      "X-New-Chat": isNewChat ? "1" : "0",
      "X-RateLimit-Remaining": String(limit.remaining),
    },
  });
}
