"use client";

import { useRef, useEffect } from "react";
import { useTalkingHead } from "@/hooks/use-talking-head";
import type { AudioInput, SpeakOptions, SubtitleCallback } from "@met4citizen/talkinghead";

export interface AvatarMethods {
  speakAudio: (audio: AudioInput, opt?: SpeakOptions | null, onsubtitles?: SubtitleCallback | null) => void;
  stopSpeaking: () => void;
  setMood: (mood: string) => void;
  setMixerGain: (speech: number | null, background?: number | null, fadeSecs?: number) => void;
}

interface TalkingHeadWrapperProps {
  onReady?: (methods: AvatarMethods) => void;
  onError?: (error: string) => void;
  onLoadingChange?: (loading: boolean) => void;
}

export function TalkingHeadWrapper({
  onReady,
  onError,
  onLoadingChange,
}: TalkingHeadWrapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isLoading, isReady, error, speakAudio, stopSpeaking, setMood, setMixerGain } =
    useTalkingHead(containerRef);

  const notifiedReady = useRef(false);
  const notifiedError = useRef<string | null>(null);
  const notifiedLoading = useRef<boolean | null>(null);

  // Provide methods to parent when ready
  useEffect(() => {
    if (isReady && !notifiedReady.current) {
      notifiedReady.current = true;
      onReady?.({ speakAudio, stopSpeaking, setMood, setMixerGain });
    }
  }, [isReady, onReady, speakAudio, stopSpeaking, setMood, setMixerGain]);

  useEffect(() => {
    if (error && notifiedError.current !== error) {
      notifiedError.current = error;
      onError?.(error);
    }
  }, [error, onError]);

  useEffect(() => {
    if (notifiedLoading.current !== isLoading) {
      notifiedLoading.current = isLoading;
      onLoadingChange?.(isLoading);
    }
  }, [isLoading, onLoadingChange]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      style={{
        position: "relative",
        overflow: "hidden",
      }}
      role="img"
      aria-label="3D avatar"
    />
  );
}
