"use client";

import { useRef, useCallback, useState } from "react";
import type { AudioInput } from "@met4citizen/talkinghead";
import { preprocessForTTS } from "@/lib/tts/preprocessor";

interface TTSResponse {
  audio: string; // base64
  words: string[];
  starts: number[];
  ends: number[];
}

interface UseTTSOptions {
  /** Called with AudioInput when TTS audio is ready for the avatar */
  onAudioReady?: (input: AudioInput) => void;
  /** Called when speech starts playing */
  onSpeakingStart?: () => void;
  /** Called when all queued speech finishes */
  onSpeakingEnd?: () => void;
  /** Playback speed multiplier (1, 1.25, 1.5) */
  speed?: number;
}

export function useTTS(options: UseTTSOptions = {}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const queueRef = useRef<string[]>([]);
  const processingRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(false);
  const enabledRef = useRef(true);
  const speedRef = useRef(options.speed ?? 1);

  // Lazy AudioContext creation (browser autoplay policy)
  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext({ sampleRate: 22050 });
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const processQueue = useCallback(async () => {
    if (processingRef.current || queueRef.current.length === 0) return;
    processingRef.current = true;
    setIsSpeaking(true);
    options.onSpeakingStart?.();
    setTtsError(null);

    while (queueRef.current.length > 0) {
      const sentence = queueRef.current.shift()!;

      if (!enabledRef.current) continue;

      try {
        // Call TTS API
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: sentence, speed: speedRef.current }),
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({}));
          throw new Error(err.error || `TTS HTTP ${response.status}`);
        }

        const data: TTSResponse = await response.json();

        // Decode base64 audio to ArrayBuffer
        const audioCtx = getAudioContext();
        const binaryString = atob(data.audio);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        // Convert Cartesia/ElevenLabs timestamps to TalkingHead format
        // TalkingHead expects milliseconds for wtimes and wdurations
        const wtimes = data.starts.map((s) => s * 1000);
        const wdurations = data.starts.map(
          (s, i) => (data.ends[i] - s) * 1000
        );

        const audioInput: AudioInput = {
          audio: [bytes.buffer as ArrayBuffer],
          words: data.words,
          wtimes,
          wdurations,
        };

        // Feed to TalkingHead via callback
        options.onAudioReady?.(audioInput);

        // Estimate playback duration and wait for it to roughly finish
        // before processing next sentence (TalkingHead queues internally too)
        const lastEnd = data.ends[data.ends.length - 1] ?? 0;
        const durationMs = lastEnd * 1000;
        if (durationMs > 0) {
          // Wait for ~80% of duration to allow overlap/prefetch
          await new Promise((r) =>
            setTimeout(r, Math.max(durationMs * 0.8, 200))
          );
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "TTS failed";
        if (process.env.NODE_ENV === "development") console.warn("TTS error for sentence:", msg);
        setTtsError(msg);
        // Continue with next sentence — don't block the queue
      }
    }

    processingRef.current = false;
    setIsSpeaking(false);
    options.onSpeakingEnd?.();
  }, [getAudioContext, options]);

  /** Add a sentence to the TTS queue */
  const enqueueSentence = useCallback(
    (sentence: string) => {
      if (!enabledRef.current) return;
      const processed = preprocessForTTS(sentence.trim());
      if (!processed) return;

      // Split long sentences (>500 chars) into smaller chunks at natural breaks
      if (processed.length > 500) {
        const parts = processed.match(/.{1,450}[^a-zA-Z]*/g) || [processed];
        queueRef.current.push(...parts.map((p) => p.trim()).filter(Boolean));
      } else {
        queueRef.current.push(processed);
      }

      processQueue();
    },
    [processQueue]
  );

  /** Clear the TTS queue */
  const clearQueue = useCallback(() => {
    queueRef.current = [];
    processingRef.current = false;
    setIsSpeaking(false);
  }, []);

  /** Set muted state (passed to avatar controls) */
  const setMuted = useCallback((muted: boolean) => {
    mutedRef.current = muted;
  }, []);

  /** Enable/disable TTS entirely */
  const setEnabled = useCallback((enabled: boolean) => {
    enabledRef.current = enabled;
    if (!enabled) {
      clearQueue();
    }
  }, [clearQueue]);

  /** Set playback speed */
  const setSpeed = useCallback((speed: number) => {
    speedRef.current = speed;
  }, []);

  return {
    isSpeaking,
    ttsError,
    enqueueSentence,
    clearQueue,
    setMuted,
    setEnabled,
    setSpeed,
    isMuted: mutedRef.current,
  };
}
