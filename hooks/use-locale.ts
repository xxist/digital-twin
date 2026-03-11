"use client";

import { useState, useCallback } from "react";
import { initLocale, setLocale, t, type Locale } from "@/lib/i18n";

export function useLocale() {
  const [locale, setLocaleState] = useState<Locale>(() => initLocale());

  const changeLocale = useCallback((l: Locale) => {
    setLocale(l);
    setLocaleState(l);
  }, []);

  return { locale, changeLocale, t };
}
