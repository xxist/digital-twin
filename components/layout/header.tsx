"use client";

import { useState } from "react";
import Link from "next/link";
import { Linkedin, Mail } from "lucide-react";
import { LanguageSelector } from "@/components/shared/language-selector";
import { CalendarEmbed, hasCalendarLink } from "@/components/shared/calendar-embed";
import { useLocale } from "@/hooks/use-locale";

export function Header() {
  const [calOpen, setCalOpen] = useState(false);
  const { locale, changeLocale } = useLocale();

  const handleQuickTouch = () => {
    if (hasCalendarLink()) {
      setCalOpen(true);
    } else {
      window.location.href = "mailto:hello@example.com";
    }
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 px-4 pt-4">
        <nav
          className="mx-auto flex max-w-6xl items-center justify-between rounded-[90px] bg-background-dark px-5 py-2 text-foreground-light"
          style={{ padding: "8px 12px 8px 20px" }}
        >
          {/* Logo / Wordmark — UPDATE: Change initials and portfolio URL */}
          <Link
            href="#"
            className="flex items-center gap-2 text-sm font-medium tracking-[-0.5px] transition-opacity hover:opacity-80"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-yellow text-background-dark text-xs font-bold">
              DT
            </span>
            <span className="hidden sm:inline">Digital Twin</span>
          </Link>

          {/* Nav Links — UPDATE: Point to your portfolio */}
          <div className="flex items-center gap-1">
            <Link
              href="#"
              className="rounded-full px-4 py-1.5 text-sm font-medium tracking-[-0.5px] transition-colors hover:bg-white/10"
            >
              Home
            </Link>
            <Link
              href="#"
              className="hidden sm:inline-flex rounded-full px-4 py-1.5 text-sm font-medium tracking-[-0.5px] transition-colors hover:bg-white/10"
            >
              About
            </Link>
            <Link
              href="#"
              className="hidden sm:inline-flex rounded-full px-4 py-1.5 text-sm font-medium tracking-[-0.5px] transition-colors hover:bg-white/10"
            >
              Projects
            </Link>
          </div>

          {/* Right side: language + social + CTA — UPDATE: Your social links */}
          <div className="flex items-center gap-2">
            <LanguageSelector locale={locale} onLocaleChange={changeLocale} />
            <Link
              href="#"
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"
              aria-label="LinkedIn"
            >
              <Linkedin className="h-4 w-4" />
            </Link>
            <Link
              href="mailto:hello@example.com"
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"
              aria-label="Email"
            >
              <Mail className="h-4 w-4" />
            </Link>
            <button
              onClick={handleQuickTouch}
              className="ml-1 rounded-full bg-accent-yellow px-4 py-1.5 text-sm font-medium tracking-[-0.5px] text-background-dark transition-colors hover:bg-accent-yellow-hover cursor-pointer"
            >
              Quick Touch
            </button>
          </div>
        </nav>
      </header>

      <CalendarEmbed open={calOpen} onOpenChange={setCalOpen} />
    </>
  );
}
