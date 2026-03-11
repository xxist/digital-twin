"use client";

import { useState, useRef, useCallback, useEffect } from "react";

type VoiceInputStatus = "idle" | "listening" | "processing";

interface UseVoiceInputOptions {
  /** Called when final transcript is ready */
  onTranscript?: (text: string) => void;
  /** Max recording duration in ms (default 120_000 = 2 min) */
  maxDuration?: number;
  /** Silence timeout in ms (default 30_000 = 30s) — Web Speech API handles this natively */
  silenceTimeout?: number;
}

interface UseVoiceInputReturn {
  status: VoiceInputStatus;
  interimText: string;
  isSupported: boolean;
  error: string | null;
  start: () => void;
  stop: () => void;
}

// Check if Web Speech API is available
function hasWebSpeechAPI(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as Window;
  return !!(win.SpeechRecognition || win.webkitSpeechRecognition);
}

function getSpeechRecognition():
  | (new () => SpeechRecognition)
  | null {
  if (typeof window === "undefined") return null;
  const win = window as Window;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function useVoiceInput(
  options: UseVoiceInputOptions = {}
): UseVoiceInputReturn {
  const {
    onTranscript,
    maxDuration = 120_000,
  } = options;

  const [status, setStatus] = useState<VoiceInputStatus>("idle");
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSupported] = useState(() => hasWebSpeechAPI());

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const maxDurationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finalTranscriptRef = useRef("");
  const stoppedManuallyRef = useRef(false);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (maxDurationTimerRef.current) clearTimeout(maxDurationTimerRef.current);
    };
  }, []);

  // --- Web Speech API path ---
  const startWebSpeech = useCallback(() => {
    const SpeechRecognitionCtor = getSpeechRecognition();
    if (!SpeechRecognitionCtor) return;

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    finalTranscriptRef.current = "";
    stoppedManuallyRef.current = false;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      let final = "";

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          final += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }

      finalTranscriptRef.current = final;
      setInterimText(interim || final);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      // "no-speech" and "aborted" are expected when user stops
      if (event.error === "no-speech" || event.error === "aborted") {
        setStatus("idle");
        setInterimText("");
        return;
      }
      if (event.error === "not-allowed") {
        setError("Microphone access denied. Please allow microphone permissions.");
      } else {
        setError(`Speech recognition error: ${event.error}`);
      }
      setStatus("idle");
      setInterimText("");
    };

    recognition.onend = () => {
      if (maxDurationTimerRef.current) {
        clearTimeout(maxDurationTimerRef.current);
        maxDurationTimerRef.current = null;
      }

      const transcript = finalTranscriptRef.current.trim();
      if (transcript) {
        onTranscript?.(transcript);
      }

      setStatus("idle");
      setInterimText("");
      finalTranscriptRef.current = "";
    };

    recognition.start();
    recognitionRef.current = recognition;
    setStatus("listening");
    setError(null);

    // Max duration safety
    maxDurationTimerRef.current = setTimeout(() => {
      recognition.stop();
    }, maxDuration);
  }, [maxDuration, onTranscript]);

  // --- MediaRecorder + Whisper fallback path ---
  const startWhisperFallback = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : "audio/webm",
      });
      mediaRecorderRef.current = mediaRecorder;

      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        if (chunks.length === 0) {
          setStatus("idle");
          return;
        }

        setStatus("processing");

        try {
          const audioBlob = new Blob(chunks, { type: "audio/webm" });
          const formData = new FormData();
          formData.append("audio", audioBlob, "recording.webm");

          const response = await fetch("/api/transcribe", {
            method: "POST",
            body: formData,
          });

          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `HTTP ${response.status}`);
          }

          const { text } = await response.json();
          if (text?.trim()) {
            onTranscript?.(text.trim());
          }
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Transcription failed"
          );
        }

        setStatus("idle");
        setInterimText("");
      };

      mediaRecorder.start(1000); // collect data every second
      setStatus("listening");
      setError(null);
      setInterimText("Listening...");

      // Max duration safety
      maxDurationTimerRef.current = setTimeout(() => {
        if (mediaRecorder.state === "recording") {
          mediaRecorder.stop();
        }
      }, maxDuration);
    } catch (err) {
      if (
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")
      ) {
        setError("Microphone access denied. Please allow microphone permissions.");
      } else {
        setError("Could not access microphone.");
      }
      setStatus("idle");
    }
  }, [maxDuration, onTranscript]);

  const start = useCallback(() => {
    if (status !== "idle") return;
    setError(null);

    if (isSupported) {
      startWebSpeech();
    } else {
      startWhisperFallback();
    }
  }, [status, isSupported, startWebSpeech, startWhisperFallback]);

  const stop = useCallback(() => {
    stoppedManuallyRef.current = true;
    if (maxDurationTimerRef.current) {
      clearTimeout(maxDurationTimerRef.current);
      maxDurationTimerRef.current = null;
    }

    // Stop Web Speech API
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    // Stop MediaRecorder
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === "recording"
    ) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
  }, []);

  return {
    status,
    interimText,
    isSupported,
    error,
    start,
    stop,
  };
}
