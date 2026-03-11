"use client";

import { Calendar } from "lucide-react";
import { openCalendar, hasCalendarLink } from "@/components/shared/calendar-embed";
import { t } from "@/lib/i18n";

export function CalendarCTA() {
  if (!hasCalendarLink()) return null;

  return (
    <div className="animate-[fadeSlideIn_0.3s_ease-out] mx-auto my-2 w-full max-w-[85%]">
      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-surface px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-foreground">
          <Calendar className="h-4 w-4 shrink-0 text-muted-dark" />
          <span>{t('calendar.cta')}</span>
        </div>
        <button
          onClick={() => openCalendar()}
          className="shrink-0 rounded-full bg-background-dark px-3 py-1.5 text-xs font-medium text-foreground-light transition-colors hover:bg-background-dark/80"
        >
          {t('calendar.book')}
        </button>
      </div>
    </div>
  );
}
