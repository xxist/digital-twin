"use client";

import { WifiOff } from "lucide-react";
import { useNetworkStatus } from "@/hooks/use-network-status";

export function OfflineBanner() {
  const isOnline = useNetworkStatus();

  if (isOnline) return null;

  return (
    <div
      className="fixed top-20 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-full bg-background-dark px-4 py-2 text-sm text-foreground-light shadow-lg"
      role="alert"
    >
      <WifiOff className="h-4 w-4 text-accent-yellow" />
      <span>You&apos;re offline — Reconnecting...</span>
    </div>
  );
}
