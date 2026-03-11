"use client";

import { useState, useCallback, useRef } from "react";
import type { Message, ChatState } from "@/types/chat";
import { CONFIG } from "@/lib/constants";
import { useSentenceBuffer } from "./use-sentence-buffer";
import { trackEvent } from "@/lib/analytics";

let messageIdCounter = 0;
function createId(): string {
  return `msg_${Date.now()}_${++messageIdCounter}`;
}

// Fire-and-forget helper — never blocks UI
function fireAndForget(url: string, body: Record<string, unknown>, method: string = "POST") {
  fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {
    // Silently ignore persistence errors
  });
}

// Extract visitor context from conversation messages
function extractVisitorContext(messages: Message[]): {
  visitorName?: string;
  visitorEmail?: string;
  company?: string;
  role?: string;
  messagePreview: string;
} {
  const userMessages = messages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join(" ");

  const preview = messages
    .slice(0, 6)
    .map((m) => `${m.role === "user" ? "Visitor" : "AI"}: ${m.content}`)
    .join("\n")
    .slice(0, 600);

  // Basic extraction patterns — best effort, not critical
  const emailMatch = userMessages.match(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/
  );

  return {
    visitorEmail: emailMatch?.[0],
    messagePreview: preview,
  };
}

interface UseChatOptions {
  onSentence?: (sentence: string) => void;
  persona?: string;
}

export function useChat(options: UseChatOptions = {}) {
  const [state, setState] = useState<ChatState>({
    messages: [],
    isStreaming: false,
    error: null,
  });
  const [isThinking, setIsThinking] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const sessionCreatedRef = useRef(false);
  const messageCountRef = useRef(0);
  const visitorNotifiedRef = useRef(false);
  const messagesRef = useRef<Message[]>([]);

  const { addChunk, flush, reset } = useSentenceBuffer(
    options.onSentence ?? (() => {})
  );

  // Create a session on first message (fire-and-forget)
  const ensureSession = useCallback(() => {
    if (sessionCreatedRef.current) return;
    sessionCreatedRef.current = true;

    fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visitorId: crypto.randomUUID(),
        referrer: document.referrer || null,
        userAgent: navigator.userAgent,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.sessionId) {
          sessionIdRef.current = data.sessionId;
          trackEvent("session_started");
        }
      })
      .catch(() => {
        // Silently ignore
      });
  }, []);

  // Persist a single message (fire-and-forget)
  const persistMessage = useCallback(
    (role: "user" | "assistant", content: string) => {
      const sid = sessionIdRef.current;
      if (!sid) return;
      fireAndForget("/api/messages", { sessionId: sid, role, content });
      messageCountRef.current++;
      // Update session message count
      fetch("/api/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sid,
          messageCount: messageCountRef.current,
        }),
      }).catch(() => {});
    },
    []
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmedText = text.trim();
      if (!trimmedText || state.isStreaming) return;

      // Start session on first message
      ensureSession();

      // Add user message
      const userMessage: Message = {
        id: createId(),
        role: "user",
        content: trimmedText,
        timestamp: Date.now(),
      };

      setState((prev) => {
        const messages = [...prev.messages, userMessage];
        const trimmed =
          messages.length > CONFIG.MAX_VISIBLE_MESSAGES
            ? messages.slice(-CONFIG.MAX_VISIBLE_MESSAGES)
            : messages;
        messagesRef.current = trimmed;
        return { messages: trimmed, isStreaming: true, error: null };
      });

      setIsThinking(true);
      reset();

      // Prepare messages for API (role + content only)
      const apiMessages = [
        ...state.messages.map((m) => ({ role: m.role, content: m.content })),
        { role: "user" as const, content: trimmedText },
      ];

      const assistantMessage: Message = {
        id: createId(),
        role: "assistant",
        content: "",
        timestamp: Date.now(),
      };

      let retries = 0;
      const maxRetries = 1;

      while (retries <= maxRetries) {
        abortControllerRef.current = new AbortController();

        try {
          const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: apiMessages, persona: options.persona }),
            signal: abortControllerRef.current.signal,
          });

          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(
              errData.error || `HTTP ${response.status}`
            );
          }

          const reader = response.body?.getReader();
          if (!reader) throw new Error("No response body");

          const decoder = new TextDecoder();
          let firstChunk = true;

          setState((prev) => {
            const updated = [...prev.messages, { ...assistantMessage }];
            messagesRef.current = updated;
            return { ...prev, messages: updated };
          });

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const text = decoder.decode(value, { stream: true });
            const lines = text.split("\n");

            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const data = line.slice(6);

              if (data === "[DONE]") {
                flush();
                break;
              }

              try {
                const parsed = JSON.parse(data);
                if (parsed.content) {
                  if (firstChunk) {
                    setIsThinking(false);
                    firstChunk = false;
                  }

                  assistantMessage.content += parsed.content;
                  addChunk(parsed.content);

                  setState((prev) => {
                    const updated = prev.messages.map((m) =>
                      m.id === assistantMessage.id
                        ? { ...m, content: assistantMessage.content }
                        : m
                    );
                    messagesRef.current = updated;
                    return { ...prev, messages: updated };
                  });
                }
                if (parsed.error) {
                  throw new Error(parsed.error);
                }
              } catch (e) {
                if (e instanceof SyntaxError) continue;
                throw e;
              }
            }
          }

          // Success — persist messages and break retry loop
          persistMessage("user", trimmedText);
          if (assistantMessage.content) {
            persistMessage("assistant", assistantMessage.content);
          }
          trackEvent("message_sent", { length: trimmedText.length });

          // After 2nd user message, send visitor notification (once)
          if (messageCountRef.current >= 2 && !visitorNotifiedRef.current) {
            visitorNotifiedRef.current = true;
            const allMessages = messagesRef.current;
            const context = extractVisitorContext(allMessages);
            const sid = sessionIdRef.current;
            fireAndForget("/api/notify", {
              ...context,
              sessionId: sid,
            });
            if (sid && context.visitorEmail) {
              fireAndForget("/api/session", {
                sessionId: sid,
                visitorEmail: context.visitorEmail,
              }, "PATCH");
            }
          }

          setState((prev) => ({ ...prev, isStreaming: false }));
          setIsThinking(false);
          return;
        } catch (err) {
          if ((err as Error).name === "AbortError") {
            setState((prev) => ({ ...prev, isStreaming: false }));
            setIsThinking(false);
            return;
          }

          retries++;
          if (retries > maxRetries) {
            const errorMsg =
              (err as Error).message || "Something went wrong.";
            setState((prev) => ({
              ...prev,
              isStreaming: false,
              error: errorMsg,
            }));
            setIsThinking(false);
            return;
          }

          // Wait 2s before retry (backoff)
          await new Promise((r) => setTimeout(r, 2000));
        }
      }
    },
    [state.messages, state.isStreaming, addChunk, flush, reset, ensureSession, persistMessage]
  );

  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
    flush();
    setState((prev) => ({ ...prev, isStreaming: false }));
    setIsThinking(false);
  }, [flush]);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return {
    messages: state.messages,
    isStreaming: state.isStreaming,
    isThinking,
    error: state.error,
    sendMessage,
    stopStreaming,
    clearError,
  };
}
