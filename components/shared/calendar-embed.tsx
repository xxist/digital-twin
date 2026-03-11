"use client";

import { useCallback } from "react";
import { Calendar } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const CAL_LINK = process.env.NEXT_PUBLIC_CAL_LINK;

export function hasCalendarLink(): boolean {
  return !!CAL_LINK;
}

export function openCalendar(): void {
  if (CAL_LINK) {
    window.open(CAL_LINK, "_blank", "noopener,noreferrer");
  }
}

interface CalendarEmbedProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: "inline" | "popup";
}

export function CalendarEmbed({
  open,
  onOpenChange,
  mode = "inline",
}: CalendarEmbedProps) {
  if (!CAL_LINK) return null;

  const handleOpenExternal = useCallback(() => {
    openCalendar();
    onOpenChange(false);
  }, [onOpenChange]);

  if (mode === "popup") {
    // Just opens in new tab
    if (open) {
      openCalendar();
      onOpenChange(false);
    }
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-4 w-4" />
            Book a Call
          </DialogTitle>
          <DialogDescription>
            Schedule a time to chat directly.
          </DialogDescription>
        </DialogHeader>
        <div className="relative w-full overflow-hidden rounded-[var(--radius-sm)]">
          <iframe
            src={CAL_LINK}
            className="h-[500px] w-full border-0"
            title="Book a call"
            loading="lazy"
          />
        </div>
        <button
          onClick={handleOpenExternal}
          className="text-xs text-muted-dark underline hover:text-foreground transition-colors"
        >
          Open in new tab instead
        </button>
      </DialogContent>
    </Dialog>
  );
}
