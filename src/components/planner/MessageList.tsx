"use client";

import React, { useEffect, useRef } from "react";
import { ArrowUpRight, UserRound } from "lucide-react";
import { TripmateMark } from "@/components/layout/TripmateLogo";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { MessageAttachments } from "./MessageAttachments";
import type { ChatMessage } from "@/types/chat";

const SUGGESTED_PROMPTS = [
  "4-day Goa beach & seafood itinerary from Mumbai next month for 2 under ₹35,000",
  "Where can I fly from BOM for a 5-day trip in INR right now?",
  "5-day Kerala backwaters & Munnar plan from Mumbai for a family of 3",
  "Compare flights and 4+ rated hotels in Jaipur for 3 nights next month",
];

export function MessageList({
  messages,
  streaming,
  onPickPrompt,
}: {
  messages: ChatMessage[];
  streaming: boolean;
  onPickPrompt: (prompt: string) => void;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, streaming]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
        <TripmateMark className="mb-4 h-12 w-12 rounded-2xl" />
        <h2 className="text-xl font-extrabold tracking-[-0.02em] text-ink-primary sm:text-2xl">
          Where to next?
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink-secondary sm:text-sm">
          Share your dates, travellers, budget in <strong>INR</strong>, and
          travel style — or start from an idea below.
        </p>

        <div className="mt-6 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onPickPrompt(prompt)}
              className="glass-surface-subtle glass-interactive group flex cursor-pointer items-start justify-between gap-2.5 rounded-2xl p-3.5 text-left text-xs leading-relaxed font-medium text-ink-primary"
            >
              <span>{prompt}</span>
              <ArrowUpRight
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted transition-colors group-hover:text-brand-accent"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4 sm:px-5">
      {messages.map((msg) =>
        msg.role === "user" ? (
          <div key={msg.id} className="flex justify-end">
            <div className="flex max-w-[85%] items-start gap-2.5 sm:max-w-[72%]">
              <div className="rounded-3xl rounded-tr-md bg-[#007BA7] px-4 py-3 text-sm leading-relaxed text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_16px_-6px_rgba(0,123,167,0.45)]">
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
              <span className="mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#007BA7]/12 text-brand-accent sm:flex">
                <UserRound className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </div>
        ) : (
          <div key={msg.id} className="flex justify-start">
            <div className="flex w-full max-w-3xl items-start gap-3">
              <TripmateMark className="mt-1 hidden h-8 w-8 rounded-xl sm:inline-flex" />
              <div className="glass-surface min-w-0 flex-1 space-y-4 rounded-3xl rounded-tl-md p-4 sm:p-6">
                {msg.content ? (
                  <div className="max-w-[68ch]">
                    <MarkdownRenderer content={msg.content} />
                  </div>
                ) : msg.pending ? (
                  <p className="animate-pulse text-xs font-medium text-ink-muted">
                    Checking live travel availability...
                  </p>
                ) : null}

                <MessageAttachments metadata={msg.metadata} />
              </div>
            </div>
          </div>
        )
      )}
      <div ref={bottomRef} />
    </div>
  );
}
