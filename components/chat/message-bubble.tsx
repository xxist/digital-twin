"use client";

import { useState, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import { Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { PROJECT_LINKS } from "@/lib/constants";
import { ProjectLinkCard } from "./project-link-card";
import { CalendarCTA } from "./calendar-cta";
import type { Message } from "@/types/chat";

// Track which projects have already been shown across the conversation
const shownProjects = new Set<string>();
let calendarShown = false;

export function resetShownProjects() {
  shownProjects.clear();
  calendarShown = false;
}

// Only trigger on explicit booking language, not generic words
const CALENDAR_KEYWORDS = [
  "book a call",
  "book a time",
  "book 15 minutes",
  "calendly.com",
  "get in touch",
];

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const time = new Date(message.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  // Detect project mentions in assistant messages (max 2, only show once per project)
  const detectedProjects = useMemo(() => {
    if (isUser || !message.content) return [];
    const contentLower = message.content.toLowerCase();
    const matches: { name: string; url: string; description?: string }[] = [];

    for (const [name, data] of Object.entries(PROJECT_LINKS)) {
      if (matches.length >= 2) break;
      if (shownProjects.has(name)) continue;
      if (contentLower.includes(name.toLowerCase())) {
        matches.push({ name, ...data });
        shownProjects.add(name);
      }
    }
    return matches;
  }, [isUser, message.content]);

  // Detect calendar-related mentions (only show once per conversation)
  const showCalendarCTA = useMemo(() => {
    if (isUser || !message.content || calendarShown) return false;
    const contentLower = message.content.toLowerCase();
    const match = CALENDAR_KEYWORDS.some((kw) => contentLower.includes(kw));
    if (match) calendarShown = true;
    return match;
  }, [isUser, message.content]);

  return (
    <div
      className={cn(
        "group flex w-full flex-col animate-[fadeSlideIn_0.3s_ease-out] gap-1",
        isUser ? "items-end" : "items-start"
      )}
    >
      <div
        className={cn(
          "relative max-w-[85%] rounded-[16px] px-4 py-3 text-sm leading-relaxed",
          isUser
            ? "bg-background-dark text-foreground-light rounded-br-[4px]"
            : "bg-surface text-foreground rounded-bl-[4px]"
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5 prose-code:rounded prose-code:bg-background-dark/10 prose-code:px-1 prose-code:py-0.5 prose-code:text-xs prose-pre:bg-background-dark prose-pre:text-foreground-light prose-pre:rounded-[8px]">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        )}

        <div
          className={cn(
            "mt-1 flex items-center gap-2 text-[10px]",
            isUser ? "justify-end text-foreground-light/40" : "justify-start text-muted-dark"
          )}
        >
          <span>{time}</span>
          {!isUser && message.content && (
            <button
              onClick={handleCopy}
              className="opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
              aria-label="Copy message"
            >
              {copied ? (
                <Check className="h-3 w-3" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Project link cards below assistant messages */}
      {detectedProjects.length > 0 && (
        <div className="flex w-full max-w-[85%] flex-col gap-1.5 mt-1">
          {detectedProjects.map((project) => (
            <ProjectLinkCard
              key={project.name}
              name={project.name}
              description={project.description}
              url={project.url}
            />
          ))}
        </div>
      )}

      {/* Calendar CTA below assistant messages mentioning scheduling */}
      {showCalendarCTA && <CalendarCTA />}
    </div>
  );
}
