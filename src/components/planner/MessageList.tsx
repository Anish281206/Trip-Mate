"use client";

import React, { useEffect, useRef } from "react";
import { Compass, Sparkles, UserRound } from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { MessageAttachments } from "./MessageAttachments";
import type { ChatMessage } from "@/types/chat";

const SUGGESTED_PROMPTS = [
  "Plan a 4-day Goa beach & seafood itinerary from Mumbai next month for 2 people under ₹35,000",
  "Where can I fly from BOM for a 5-day trip in INR right now?",
  "Plan a 5-day Kerala backwaters & Munnar trip from Mumbai for a family of 3",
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
      <div className="flex flex-1 flex-col items-center justify-center px-3 py-8 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#007BA7] text-white shadow-[0_10px_24px_-8px_rgba(0,123,167,0.65)]">
          <Sparkles className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-extrabold tracking-tight text-ink-primary sm:text-2xl">
          Plan your trip with live travel data
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-ink-secondary sm:text-sm">
          Share your origin (default <strong>BOM</strong>), dates, budget in{" "}
          <strong>INR</strong>, travellers, and interests — or pick a starter
          below.
        </p>

        <div className="mt-6 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onPickPrompt(prompt)}
              className="glass-surface-subtle glass-interactive flex cursor-pointer items-start gap-2.5 rounded-2xl p-3.5 text-left text-xs leading-relaxed font-medium text-ink-primary"
            >
              <Compass
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent"
                aria-hidden="true"
              />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-5 overflow-y-auto px-2 py-4 sm:px-4">
      {messages.map((msg) =>
        msg.role === "user" ? (
          <div key={msg.id} className="flex justify-end">
            <div className="flex max-w-[85%] items-start gap-2.5 sm:max-w-[75%]">
              <div className="rounded-3xl rounded-tr-md bg-[#007BA7] px-4 py-3 text-sm leading-relaxed text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_8px_20px_-8px_rgba(0,123,167,0.55)]">
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
              <span className="mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#007BA7]/15 text-brand-accent sm:flex">
                <UserRound className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </div>
        ) : (
          <div key={msg.id} className="flex justify-start">
            <div className="flex w-full max-w-3xl items-start gap-3">
              <span className="mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#007BA7] text-white shadow-sm sm:flex">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="glass-surface min-w-0 flex-1 space-y-4 rounded-3xl rounded-tl-md p-4 sm:p-5">
                {msg.content ? (
                  <MarkdownRenderer content={msg.content} />
                ) : msg.pending ? (
                  <p className="animate-pulse text-xs font-medium text-ink-muted">
                    Thinking and checking live travel data...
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
