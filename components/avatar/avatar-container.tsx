"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { AvatarControls } from "./avatar-controls";
import type { AvatarMethods } from "./talking-head-wrapper";

const TalkingHeadWrapper = dynamic(
  () =>
    import("./talking-head-wrapper").then((mod) => mod.TalkingHeadWrapper),
  { ssr: false }
);

interface AvatarContainerProps {
  className?: string;
  onAvatarReady?: (methods: AvatarMethods) => void;
  onMuteToggle?: (muted: boolean) => void;
  onSpeedChange?: (speed: number) => void;
}

export function AvatarContainer({
  className,
  onAvatarReady,
  onMuteToggle,
  onSpeedChange,
}: AvatarContainerProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarEnabled, setAvatarEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const avatarMethodsRef = useRef<AvatarMethods | null>(null);

  // Detect prefers-reduced-motion and skip 3D avatar
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      setIsLoading(false);
    }
  }, []);

  const handleReady = useCallback(
    (methods: AvatarMethods) => {
      avatarMethodsRef.current = methods;
      setIsReady(true);
      setIsLoading(false);
      onAvatarReady?.(methods);
    },
    [onAvatarReady]
  );

  const handleError = useCallback((err: string) => {
    setError(err);
    setIsLoading(false);
  }, []);

  const handleLoadingChange = useCallback((loading: boolean) => {
    setIsLoading(loading);
  }, []);

  const handleMuteToggle = useCallback(
    (muted: boolean) => {
      // Wire to TalkingHead gain
      if (avatarMethodsRef.current) {
        avatarMethodsRef.current.setMixerGain(muted ? 0 : 1, null, 0.1);
      }
      onMuteToggle?.(muted);
    },
    [onMuteToggle]
  );

  const handleAvatarToggle = useCallback((enabled: boolean) => {
    setAvatarEnabled(enabled);
  }, []);

  return (
    <div className={`relative h-full w-full overflow-hidden ${className ?? ""}`}>
      {isLoading && !error && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="flex flex-col items-center gap-3">
            <div className="h-48 w-48 lg:h-72 lg:w-72 rounded-full bg-surface-dark/30 animate-pulse" />
            <p className="text-xs text-foreground-light/40 tracking-[2px] uppercase">
              Loading Avatar...
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="flex flex-col items-center gap-3 text-center px-6">
            <div className="flex h-48 w-48 lg:h-72 lg:w-72 items-center justify-center rounded-full bg-surface-dark/50">
              <div className="text-center text-foreground-light/40">
                <div className="text-5xl lg:text-7xl font-medium tracking-[-3px]">
                  RB
                </div>
              </div>
            </div>
            <p className="text-xs text-foreground-light/30 max-w-[200px]">
              {error.includes("WebGL")
                ? "3D avatar requires WebGL support"
                : "Avatar unavailable"}
            </p>
          </div>
        </div>
      )}

      {avatarEnabled && !error && !reducedMotion && (
        <TalkingHeadWrapper
          onReady={handleReady}
          onError={handleError}
          onLoadingChange={handleLoadingChange}
        />
      )}

      {reducedMotion && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-48 w-48 lg:h-72 lg:w-72 items-center justify-center rounded-full bg-surface-dark/50">
            <div className="text-center text-foreground-light/40">
              <div className="text-5xl lg:text-7xl font-medium tracking-[-3px]">
                RB
              </div>
              <div className="mt-2 text-xs tracking-[2px] uppercase opacity-50">
                Reduced Motion
              </div>
            </div>
          </div>
        </div>
      )}

      {!avatarEnabled && !reducedMotion && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-48 w-48 lg:h-72 lg:w-72 items-center justify-center rounded-full bg-surface-dark/50">
            <div className="text-center text-foreground-light/40">
              <div className="text-5xl lg:text-7xl font-medium tracking-[-3px]">
                RB
              </div>
              <div className="mt-2 text-xs tracking-[2px] uppercase opacity-50">
                Avatar Off
              </div>
            </div>
          </div>
        </div>
      )}

      {isReady && (
        <AvatarControls
          onMuteToggle={handleMuteToggle}
          onAvatarToggle={handleAvatarToggle}
          onSpeedChange={onSpeedChange}
          avatarEnabled={avatarEnabled}
        />
      )}
    </div>
  );
}
