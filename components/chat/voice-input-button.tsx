"use client";

import { Mic, MicOff, Loader2 } from "lucide-react";
import { useVoiceInput } from "@/hooks/use-voice-input";
import { cn } from "@/lib/utils";

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
  isSpeaking?: boolean;
}

export function VoiceInputButton({
  onTranscript,
  disabled = false,
  isSpeaking = false,
}: VoiceInputButtonProps) {
  const { status, interimText, error, start, stop } = useVoiceInput({
    onTranscript,
  });

  const isListening = status === "listening";
  const isProcessing = status === "processing";
  const isDisabled = disabled || isSpeaking || isProcessing;

  const handleClick = () => {
    if (isListening) {
      stop();
    } else if (!isDisabled) {
      start();
    }
  };

  return (
    <div className="relative">
      {/* Interim text preview */}
      {isListening && interimText && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-dark shadow-md">
          <p className="truncate">{interimText}</p>
        </div>
      )}

      {/* Error tooltip */}
      {error && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive shadow-md">
          <p>{error}</p>
        </div>
      )}

      <button
        onClick={handleClick}
        disabled={isDisabled && !isListening}
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all",
          isListening
            ? "bg-destructive text-destructive-foreground animate-pulse"
            : isProcessing
              ? "bg-muted text-muted-dark cursor-wait"
              : "bg-transparent text-muted-dark hover:text-foreground hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed"
        )}
        aria-label={
          isListening
            ? "Stop recording"
            : isSpeaking
              ? "Wait for avatar to finish speaking"
              : "Voice input"
        }
        title={
          isSpeaking
            ? "Wait for avatar to finish speaking"
            : isListening
              ? "Click to stop"
              : "Voice input"
        }
      >
        {isProcessing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isListening ? (
          <MicOff className="h-4 w-4" />
        ) : (
          <Mic className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}
