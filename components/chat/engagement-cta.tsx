"use client";

import { Calendar, Mail } from "lucide-react";
import { openCalendar, hasCalendarLink } from "@/components/shared/calendar-embed";

interface EngagementCTAProps {
  className?: string;
}

export function EngagementCTA({ className }: EngagementCTAProps) {
  return (
    <div className={`animate-[fadeSlideIn_0.3s_ease-out] mx-auto w-full max-w-[85%] ${className ?? ""}`}>
      <div className="flex flex-col gap-2 rounded-[12px] border border-border bg-surface px-4 py-3">
        <p className="text-xs text-muted-dark">
          Enjoying the conversation? Connect with the real me.
        </p>
        <div className="flex gap-2">
          {hasCalendarLink() && (
            <button
              onClick={() => openCalendar()}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-background-dark px-3 py-2 text-xs font-medium text-foreground-light transition-colors hover:bg-background-dark/80"
            >
              <Calendar className="h-3.5 w-3.5" />
              Book a Call
            </button>
          )}
          <a
            href="#contact"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-border px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface hover:border-muted-dark"
          >
            <Mail className="h-3.5 w-3.5" />
            Contact Me
          </a>
        </div>
      </div>
    </div>
  );
}
