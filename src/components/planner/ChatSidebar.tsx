"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  MessageSquare,
  PanelLeftClose,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatSummary } from "@/types/chat";

interface ChatSidebarProps {
  chats: ChatSummary[];
  activeChatId: string | null;
  desktopOpen: boolean;
  mobileOpen: boolean;
  onToggleDesktop: () => void;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectChat: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
}

export function ChatSidebar({
  chats,
  activeChatId,
  desktopOpen,
  mobileOpen,
  onToggleDesktop,
  onCloseMobile,
  onNewChat,
  onSelectChat,
  onDeleteChat,
}: ChatSidebarProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  const listContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            if (isMobile) onCloseMobile();
          }}
          className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#007BA7] px-3 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-colors duration-150 hover:bg-[#006388]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          New chat
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close chat history"
            className="glass-surface-subtle flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] text-ink-secondary hover:text-ink-primary"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleDesktop}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="glass-surface-subtle flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] text-ink-secondary hover:text-ink-primary"
          >
            <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between px-2">
        <p className="text-xs font-medium text-ink-muted">Saved trips</p>
        <span className="font-mono text-xs text-ink-muted tabular-nums">
          {chats.length}
        </span>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto">
        {chats.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-ink-muted">
            Saved conversations appear here.
          </p>
        ) : (
          chats.map((chat) => {
            const active = chat.id === activeChatId;
            return (
              <div
                key={chat.id}
                className={cn(
                  "group flex h-9 items-center gap-2 rounded-lg px-2 text-sm transition-colors duration-150",
                  active
                    ? "bg-black/6 font-medium text-ink-primary dark:bg-white/10"
                    : "text-ink-secondary hover:bg-black/4 hover:text-ink-primary dark:hover:bg-white/6"
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectChat(chat.id);
                    if (isMobile) onCloseMobile();
                  }}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                >
                  <MessageSquare
                    className="h-4 w-4 shrink-0 text-ink-muted"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span className="truncate text-xs">{chat.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteChat(chat.id)}
                  aria-label={`Delete chat ${chat.title}`}
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-muted opacity-70 transition-opacity duration-150 hover:bg-rose-500/12 hover:text-rose-600 group-hover:opacity-100 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar (256px) */}
      <aside
        aria-label="Saved chats"
        className={cn(
          "glass-surface hidden shrink-0 overflow-hidden rounded-2xl transition-[width,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] md:block",
          desktopOpen ? "w-64" : "w-0 border-0 opacity-0 pointer-events-none"
        )}
      >
        <div className="h-full w-64">{listContent(false)}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              onClick={onCloseMobile}
              className="absolute inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.aside
              aria-label="Saved chats drawer"
              initial={prefersReducedMotion ? { opacity: 1 } : { x: "-100%" }}
              animate={{ x: 0, opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="glass-surface-strong relative h-full w-72 max-w-[85vw] rounded-r-2xl"
            >
              {listContent(true)}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
