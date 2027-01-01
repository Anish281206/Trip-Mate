"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, PanelLeft, Plus } from "lucide-react";
import { ChatSidebar } from "./ChatSidebar";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";
import { StatusBanner } from "@/components/ui/StatusBanner";
import type {
  AssistantMetadata,
  ChatMessage,
  ChatStreamEvent,
  ChatSummary,
  ToolActivity,
} from "@/types/chat";

interface PlannerShellProps {
  initialChats: ChatSummary[];
  initialChatId?: string | null;
  initialMessages?: ChatMessage[];
  initialPrompt?: string | null;
}

export function PlannerShell({
  initialChats,
  initialChatId = null,
  initialMessages = [],
  initialPrompt = null,
}: PlannerShellProps) {
  const router = useRouter();
  const [chats, setChats] = useState<ChatSummary[]>(initialChats);
  const [activeChatId, setActiveChatId] = useState<string | null>(initialChatId);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const autoPromptSentRef = useRef(false);

  const sendMessage = useCallback(
    async (rawText: string, chatIdOverride?: string | null) => {
      const text = rawText.trim();
      if (!text || streaming) return;

      setError(null);
      setInput("");
      setStreaming(true);

      const targetChatId =
        chatIdOverride !== undefined ? chatIdOverride : activeChatId;

      const userMsg: ChatMessage = {
        id: `local-user-${Date.now()}`,
        role: "user",
        content: text,
        metadata: {},
        createdAt: new Date().toISOString(),
      };
      const assistantPlaceholderId = `local-assistant-${Date.now()}`;
      const assistantMsg: ChatMessage = {
        id: assistantPlaceholderId,
        role: "assistant",
        content: "",
        metadata: {},
        createdAt: new Date().toISOString(),
        pending: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);

      const controller = new AbortController();
      abortRef.current = controller;

      const updateAssistant = (
        updater: (current: ChatMessage) => ChatMessage
      ) => {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantPlaceholderId ? updater(m) : m))
        );
      };

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chatId: targetChatId,
            message: text,
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? `Request failed (HTTP ${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let idx: number;
          while ((idx = buffer.indexOf("\n\n")) !== -1) {
            const rawBlock = buffer.slice(0, idx).trim();
            buffer = buffer.slice(idx + 2);
            if (!rawBlock.startsWith("data:")) continue;

            let evt: ChatStreamEvent;
            try {
              evt = JSON.parse(rawBlock.slice(5).trim()) as ChatStreamEvent;
            } catch {
              continue;
            }

            switch (evt.type) {
              case "chat": {
                setActiveChatId(evt.chatId);
                setChats((prev) => {
                  const filtered = prev.filter((c) => c.id !== evt.chatId);
                  return [
                    {
                      id: evt.chatId,
                      title: evt.title,
                      updated_at: new Date().toISOString(),
                    },
                    ...filtered,
                  ];
                });
                window.history.replaceState({}, "", `/planner/${evt.chatId}`);
                break;
              }
              case "token": {
                updateAssistant((cur) => ({
                  ...cur,
                  content: cur.content + evt.text,
                }));
                break;
              }
              case "tool_start": {
                updateAssistant((cur) => {
                  const prevTools: ToolActivity[] = cur.metadata.tools ?? [];
                  return {
                    ...cur,
                    metadata: {
                      ...cur.metadata,
                      tools: [
                        ...prevTools,
                        {
                          id: evt.id,
                          name: evt.name,
                          label: evt.label,
                          status: "running",
                        },
                      ],
                    },
                  };
                });
                break;
              }
              case "tool_end": {
                updateAssistant((cur) => {
                  const nextTools = (cur.metadata.tools ?? []).map((t) =>
                    t.id === evt.id
                      ? {
                          ...t,
                          status: (evt.ok ? "done" : "error") as ToolActivity["status"],
                          summary: evt.summary,
                        }
                      : t
                  );
                  return {
                    ...cur,
                    metadata: { ...cur.metadata, tools: nextTools },
                  };
                });
                break;
              }
              case "itinerary_saved": {
                updateAssistant((cur) => ({
                  ...cur,
                  metadata: {
                    ...cur.metadata,
                    itinerary: { id: evt.id, title: evt.title },
                  },
                }));
                break;
              }
              case "metadata": {
                updateAssistant((cur) => ({
                  ...cur,
                  metadata: evt.metadata,
                }));
                break;
              }
              case "error": {
                setError(evt.message);
                break;
              }
              case "done": {
                updateAssistant((cur) => ({
                  ...cur,
                  id: evt.messageId ?? cur.id,
                  pending: false,
                }));
                break;
              }
            }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          updateAssistant((cur) => ({ ...cur, pending: false }));
        } else {
          const message =
            err instanceof Error ? err.message : "Could not send message.";
          setError(message);
          // Remove empty assistant bubble if nothing streamed
          setMessages((prev) =>
            prev.filter(
              (m) => !(m.id === assistantPlaceholderId && !m.content.trim())
            )
          );
        }
      } finally {
        updateAssistant((cur) => ({ ...cur, pending: false }));
        setStreaming(false);
        abortRef.current = null;
      }
    },
    [activeChatId, streaming]
  );

  // Auto-submit ?prompt=... handoff from the Homepage hero bar once
  useEffect(() => {
    if (
      initialPrompt &&
      !autoPromptSentRef.current &&
      !initialChatId &&
      messages.length === 0
    ) {
      autoPromptSentRef.current = true;
      void sendMessage(initialPrompt, null);
    }
  }, [initialPrompt, initialChatId, messages.length, sendMessage]);

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleNewChat = () => {
    abortRef.current?.abort();
    setActiveChatId(null);
    setMessages([]);
    setError(null);
    setInput("");
    window.history.pushState({}, "", "/planner");
  };

  const handleSelectChat = async (chatId: string) => {
    if (chatId === activeChatId) return;
    abortRef.current?.abort();
    setError(null);
    setLoadingChat(true);
    try {
      const res = await fetch(`/api/chats/${chatId}`);
      if (!res.ok) {
        throw new Error("Could not load saved chat.");
      }
      const data = (await res.json()) as {
        chat: ChatSummary;
        messages: Array<{
          id: string;
          role: "user" | "assistant";
          content: string;
          metadata: AssistantMetadata | null;
          created_at: string;
        }>;
      };
      setActiveChatId(chatId);
      setMessages(
        data.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          metadata: m.metadata ?? {},
          createdAt: m.created_at,
        }))
      );
      window.history.pushState({}, "", `/planner/${chatId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load chat.");
    } finally {
      setLoadingChat(false);
    }
  };

  const handleDeleteChat = async (chatId: string) => {
    try {
      const res = await fetch(`/api/chats/${chatId}`, { method: "DELETE" });
      if (!res.ok) return;
      setChats((prev) => prev.filter((c) => c.id !== chatId));
      if (activeChatId === chatId) {
        setActiveChatId(null);
        setMessages([]);
        router.replace("/planner");
      }
    } catch {
      setError("Could not delete chat.");
    }
  };

  const activeTitle =
    chats.find((c) => c.id === activeChatId)?.title ?? "New Trip Plan";

  return (
    <div className="flex h-[calc(100dvh-10.5rem)] min-h-[400px] gap-3 sm:h-[calc(100dvh-11.5rem)] sm:min-h-[520px] sm:gap-4">
      <ChatSidebar
        chats={chats}
        activeChatId={activeChatId}
        desktopOpen={desktopSidebarOpen}
        mobileOpen={mobileSidebarOpen}
        onToggleDesktop={() => setDesktopSidebarOpen((p) => !p)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />

      <section
        aria-label="AI Trip Planner Conversation"
        className="glass-surface flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl"
      >
        {/* Top conversation bar */}
        <div className="flex h-14 items-center justify-between gap-2 border-b border-black/8 px-4 sm:px-5 dark:border-white/8">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile drawer button */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open saved chats"
              className="glass-surface-subtle flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:text-ink-primary md:hidden"
            >
              <PanelLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>

            {/* Desktop reopen button when collapsed */}
            {!desktopSidebarOpen ? (
              <button
                type="button"
                onClick={() => setDesktopSidebarOpen(true)}
                aria-label="Expand saved chats sidebar"
                title="Show saved chats"
                className="glass-surface-subtle hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:text-ink-primary md:flex"
              >
                <PanelLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            ) : null}

            <h1 className="truncate text-sm font-medium text-ink-primary sm:text-base">
              {activeTitle}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="glass-surface-subtle glass-interactive inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-ink-primary"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            New chat
          </button>
        </div>

        {/* Messages viewport */}
        {loadingChat ? (
          <div className="flex flex-1 items-center justify-center gap-2 text-sm text-ink-secondary">
            <Loader2 className="h-4 w-4 animate-spin text-ink-muted" strokeWidth={1.5} />
            Loading conversation
          </div>
        ) : (
          <MessageList
            messages={messages}
            streaming={streaming}
            onPickPrompt={(prompt) => void sendMessage(prompt)}
          />
        )}

        {/* Error & Input footer */}
        <div className="space-y-2 border-t border-black/8 p-3 sm:p-4 dark:border-white/8">
          {error ? <StatusBanner tone="error">{error}</StatusBanner> : null}
          <ChatInput
            value={input}
            onChange={setInput}
            onSubmit={() => void sendMessage(input)}
            onStop={handleStop}
            streaming={streaming}
            disabled={loadingChat}
          />
        </div>
      </section>
    </div>
  );
}
