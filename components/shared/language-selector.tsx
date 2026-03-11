"use client";

import { Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { LOCALE_NAMES, type Locale } from "@/lib/i18n";

interface LanguageSelectorProps {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
}

export function LanguageSelector({ locale, onLocaleChange }: LanguageSelectorProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium tracking-[-0.5px] transition-colors hover:bg-white/10"
          aria-label="Change language"
        >
          <Globe className="h-3.5 w-3.5" />
          <span className="uppercase">{locale}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[120px]">
        {(Object.entries(LOCALE_NAMES) as [Locale, string][]).map(([code, name]) => (
          <DropdownMenuItem
            key={code}
            onClick={() => onLocaleChange(code)}
            className={code === locale ? "font-semibold" : ""}
          >
            <span className="uppercase text-[10px] w-5 text-muted-dark">{code}</span>
            <span>{name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
