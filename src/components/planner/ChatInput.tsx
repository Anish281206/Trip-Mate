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
      className="glass-surface-strong flex items-end gap-2 rounded-xl p-2 transition-[border-color] duration-150 focus-within:border-[#007BA7]/60"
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
        placeholder="Ask for destinations, flights, hotels, or an itinerary"
        style={{ outline: "none", boxShadow: "none" }}
        className="bare-input max-h-40 min-h-10 flex-1 resize-none border-0 bg-transparent px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none sm:text-[15px]"
      />

      {streaming ? (
        <button
          type="button"
          onClick={onStop}
          aria-label="Stop generating"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-rose-600 text-white transition-colors duration-150 hover:bg-rose-700"
        >
          <Square className="h-4 w-4 fill-current" strokeWidth={1.5} aria-hidden="true" />
        </button>
      ) : (
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#007BA7] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-colors duration-150 hover:bg-[#006388] disabled:pointer-events-none disabled:opacity-45"
        >
          <Send className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
