"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { ArrowUp, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { CONFIG } from "@/lib/constants";
import { EXAMPLE_QUESTIONS } from "./example-questions";
import { VoiceInputButton } from "./voice-input-button";

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  isStreaming?: boolean;
  isSpeaking?: boolean;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function ChatInput({
  onSend,
  onStop,
  disabled = false,
  isStreaming = false,
  isSpeaking = false,
  inputRef: externalRef,
}: ChatInputProps) {
  const internalRef = useRef<HTMLTextAreaElement>(null);
  const textareaRef = externalRef || internalRef;
  const [value, setValue] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);

  // Rotate placeholder every 4s
  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % EXAMPLE_QUESTIONS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Auto-resize textarea
  const resize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const lineHeight = 24;
    const maxLines = 4;
    el.style.height = `${Math.min(el.scrollHeight, lineHeight * maxLines)}px`;
  }, [textareaRef]);

  useEffect(() => {
    resize();
  }, [value, resize]);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    // Reset height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isStreaming) return;
      handleSend();
    }
  };

  // Voice transcript auto-sends
  const handleVoiceTranscript = (text: string) => {
    onSend(text);
  };

  const charCount = value.length;
  const nearLimit = charCount > CONFIG.MAX_MESSAGE_LENGTH * 0.9;
  const atLimit = charCount >= CONFIG.MAX_MESSAGE_LENGTH;

  return (
    <div className="relative flex items-center gap-2 rounded-full border border-border bg-background px-3 py-2 transition-colors focus-within:border-muted-dark">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => {
          if (e.target.value.length <= CONFIG.MAX_MESSAGE_LENGTH) {
            setValue(e.target.value);
          }
        }}
        onFocus={() => {
          // On mobile, scroll input into view when virtual keyboard opens
          setTimeout(() => {
            textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
          }, 300);
        }}
        onKeyDown={handleKeyDown}
        placeholder={EXAMPLE_QUESTIONS[placeholderIdx]}
        disabled={disabled}
        rows={1}
        className={cn(
          "min-h-[24px] flex-1 resize-none bg-transparent text-sm leading-6 outline-none placeholder:text-muted disabled:opacity-50"
        )}
        aria-label="Chat message"
      />

      {nearLimit && (
        <span
          className={cn(
            "absolute right-20 bottom-3 text-[10px]",
            atLimit ? "text-destructive" : "text-muted-dark"
          )}
        >
          {charCount}/{CONFIG.MAX_MESSAGE_LENGTH}
        </span>
      )}

      <VoiceInputButton
        onTranscript={handleVoiceTranscript}
        disabled={disabled || isStreaming}
        isSpeaking={isSpeaking}
      />

      {isStreaming ? (
        <button
          onClick={onStop}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground transition-colors hover:bg-destructive/90"
          aria-label="Stop generating"
        >
          <Square className="h-3 w-3" />
        </button>
      ) : (
        <button
          onClick={handleSend}
          disabled={!value.trim() || disabled}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background-dark text-foreground-light transition-colors hover:bg-background-dark/80 disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Send message"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
