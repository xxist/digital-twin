"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { ChevronDown, FileSearch } from "lucide-react";
import { useChat } from "@/hooks/use-chat";
import { MessageBubble } from "./message-bubble";
import { TypingIndicator } from "./typing-indicator";
import { ExampleQuestions } from "./example-questions";
import { ChatInput } from "./chat-input";
import { EngagementCTA } from "./engagement-cta";
import { cn } from "@/lib/utils";

interface ChatPanelProps {
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  initialMessage?: string;
  onSentence?: (sentence: string) => void;
  isSpeaking?: boolean;
  persona?: string;
  ttsError?: string | null;
  onAnalyzeJD?: () => void;
  onThinkingChange?: (thinking: boolean) => void;
}

export function ChatPanel({ inputRef, initialMessage, onSentence, isSpeaking, persona, ttsError, onAnalyzeJD, onThinkingChange }: ChatPanelProps) {
  const { messages, isStreaming, isThinking, error, sendMessage, stopStreaming, clearError } =
    useChat({ onSentence, persona });
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [userHasScrolled, setUserHasScrolled] = useState(false);

  const hasMessages = messages.length > 0;
  const initialMessageSent = useRef(false);
  const engagementCTAShown = useRef(false);

  // Show engagement CTA once after the 4th assistant message
  const assistantCount = messages.filter((m) => m.role === "assistant").length;
  const showEngagementCTA = assistantCount >= 4 && !engagementCTAShown.current && !isStreaming;
  if (showEngagementCTA) engagementCTAShown.current = true;

  // Notify parent of thinking state for avatar mood
  useEffect(() => {
    onThinkingChange?.(isThinking);
  }, [isThinking, onThinkingChange]);

  // Send initial message if provided (e.g., from JD analysis "Continue Conversation")
  useEffect(() => {
    if (initialMessage && !initialMessageSent.current) {
      initialMessageSent.current = true;
      handleSend(initialMessage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMessage]);

  const scrollToBottom = useCallback(() => {
    const el = scrollAreaRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      setUserHasScrolled(false);
    }
  }, []);

  // Auto-scroll on new messages (unless user scrolled up)
  useEffect(() => {
    if (!userHasScrolled) {
      scrollToBottom();
    }
  }, [messages, isThinking, userHasScrolled, scrollToBottom]);

  // Track user scroll position
  const handleScroll = () => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distFromBottom < 100;
    setShowScrollBtn(!isNearBottom);
    setUserHasScrolled(!isNearBottom);
  };

  const handleSend = (text: string) => {
    clearError();
    sendMessage(text);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Scrollable message area */}
      <div
        ref={scrollAreaRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-1 py-4 scrollbar-thin"
      >
        {!hasMessages ? (
          <div className="flex h-full flex-col items-center justify-center gap-6 px-4 text-center">
            <p className="text-sm text-muted-dark">
              Start a conversation with the AI digital twin.
            </p>
            <ExampleQuestions onSelect={handleSend} visible={!hasMessages} />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {isThinking && <TypingIndicator />}
            {isStreaming && !isThinking && (
              <TypingIndicator label="Responding..." />
            )}
            {!isStreaming && isSpeaking && (
              <TypingIndicator label="Speaking..." />
            )}
            {showEngagementCTA && <EngagementCTA className="my-2" />}
          </div>
        )}
      </div>

      {/* Scroll to bottom button */}
      {showScrollBtn && (
        <div className="flex justify-center py-1">
          <button
            onClick={scrollToBottom}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background shadow-sm transition-colors hover:bg-surface"
            aria-label="Scroll to bottom"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* TTS error — subtle indicator */}
      {ttsError && !error && (
        <div className="mx-2 mb-1 flex items-center gap-1.5 px-1 text-[11px] text-muted-dark">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent-yellow" />
          Voice unavailable — showing text only
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="mx-2 mb-2 rounded-[8px] bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error.includes("HTTP") || error.includes("fetch")
            ? "Couldn\u2019t reach the AI right now. Please try again."
            : error}
          <button
            onClick={clearError}
            className="ml-2 underline hover:no-underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Input */}
      <div className={cn("flex items-center gap-2 px-1 pb-2", hasMessages && "pt-2")}>
        <div className="flex-1 min-w-0">
          <ChatInput
            onSend={handleSend}
            onStop={stopStreaming}
            disabled={false}
            isStreaming={isStreaming}
            isSpeaking={isSpeaking}
            inputRef={inputRef}
          />
        </div>
        {onAnalyzeJD && (
          <button
            onClick={onAnalyzeJD}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-yellow text-background-dark transition-colors hover:bg-accent-yellow/80"
            aria-label="Analyze a Job Description"
            title="Analyze a Job Description"
          >
            <FileSearch className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
