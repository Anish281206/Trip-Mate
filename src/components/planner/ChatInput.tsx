"use client";

import React, { useEffect, useRef } from "react";
import { Send, Square } from "lucide-react";

interface ChatInputProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  streaming: boolean;
  disabled?: boolean;
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  onStop,
  streaming,
  disabled = false,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!streaming && value.trim()) {
        onSubmit();
      }
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!streaming && value.trim()) onSubmit();
      }}
      className="glass-surface-strong flex items-end gap-2 rounded-3xl p-2 transition-shadow focus-within:border-[#007BA7]/45 sm:p-2.5"
    >
      <label htmlFor="planner-chat-input" className="sr-only">
        Ask Tripmate AI Planner
      </label>
      <textarea
        ref={textareaRef}
        id="planner-chat-input"
        rows={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask for destinations, flights, hotels, or a full day-by-day itinerary..."
        style={{ outline: "none", boxShadow: "none" }}
        className="bare-input max-h-40 min-h-[42px] flex-1 resize-none border-0 bg-transparent px-3 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none sm:text-[15px]"
      />

      {streaming ? (
        <button
          type="button"
          onClick={onStop}
          aria-label="Stop generating"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-rose-600 text-white shadow-sm transition-colors hover:bg-rose-700"
        >
          <Square className="h-4 w-4 fill-current" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#007BA7] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_8px_16px_-6px_rgba(0,123,167,0.65)] transition-all hover:bg-[#006388] disabled:pointer-events-none disabled:opacity-45"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
