"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ChatPanel } from "@/components/chat/chat-panel";
import { AvatarContainer } from "@/components/avatar/avatar-container";
import { useTTS } from "@/hooks/use-tts";
import type { AvatarMethods } from "@/components/avatar/talking-head-wrapper";

interface HeroSectionProps {
  onStartChat?: () => void;
  onAnalyzeJD?: () => void;
  chatInputRef?: React.RefObject<HTMLTextAreaElement | null>;
  pendingJDContext?: string | null;
  onConsumePendingContext?: () => string | null;
  onSpeechRef?: (fn: (text: string) => void) => void;
  persona?: string;
}

export function HeroSection({
  onStartChat,
  onAnalyzeJD,
  chatInputRef,
  pendingJDContext,
  onConsumePendingContext,
  onSpeechRef,
  persona,
}: HeroSectionProps) {
  const [chatStarted, setChatStarted] = useState(false);
  const [initialMessage, setInitialMessage] = useState<string | undefined>();
  const avatarMethodsRef = useRef<AvatarMethods | null>(null);

  // TTS pipeline: sentences → TTS API → avatar.speakAudio
  const { isSpeaking, ttsError, enqueueSentence, clearQueue, setEnabled, setSpeed } = useTTS({
    onAudioReady: (audioInput) => {
      avatarMethodsRef.current?.speakAudio(audioInput);
    },
    onSpeakingStart: () => {
      avatarMethodsRef.current?.setMood("happy");
    },
    onSpeakingEnd: () => {
      avatarMethodsRef.current?.setMood("neutral");
    },
  });

  // When avatar is ready, store its methods
  const handleAvatarReady = useCallback(
    (methods: AvatarMethods) => {
      avatarMethodsRef.current = methods;
    },
    []
  );

  // When mute is toggled, update TTS
  const handleMuteToggle = useCallback(
    (muted: boolean) => {
      // Avatar's setMixerGain is already handled in AvatarContainer
      // TTS continues to generate (lip-sync still works), just audio is muted
    },
    []
  );

  // When speed is changed, update TTS speed
  const handleSpeedChange = useCallback(
    (speed: number) => {
      setSpeed(speed);
    },
    [setSpeed]
  );

  // Sentence callback from chat → TTS queue
  const handleSentence = useCallback(
    (sentence: string) => {
      enqueueSentence(sentence);
    },
    [enqueueSentence]
  );

  // Expose enqueue function to parent for JD analysis speech
  useEffect(() => {
    onSpeechRef?.(enqueueSentence);
  }, [onSpeechRef, enqueueSentence]);

  // Avatar mood: thinking → look thoughtful, speaking → happy, idle → neutral
  const handleThinkingChange = useCallback(
    (thinking: boolean) => {
      if (thinking) {
        avatarMethodsRef.current?.setMood("love"); // subtle thoughtful expression
      }
    },
    []
  );

  const handleStartChat = () => {
    setChatStarted(true);
    onStartChat?.();
    setTimeout(() => {
      chatInputRef?.current?.focus();
    }, 100);
  };

  // When JD analysis completes and user clicks "Continue Conversation",
  // auto-start chat with the JD context as the first message
  useEffect(() => {
    if (pendingJDContext && onConsumePendingContext) {
      const context = onConsumePendingContext();
      if (context) {
        setInitialMessage(context);
        setChatStarted(true);
      }
    }
  }, [pendingJDContext, onConsumePendingContext]);

  return (
    <section id="main-content" className="min-h-screen">
      {/* Desktop: side-by-side | Tablet/Mobile: stacked */}
      <div className="mx-auto grid h-screen max-w-7xl grid-cols-1 lg:grid-cols-2">
        {/* Left: Avatar */}
        <div className="relative flex items-center justify-center bg-background-dark rounded-[24px] lg:rounded-[32px] h-[35vh] sm:h-[40vh] lg:h-full overflow-hidden">
          <AvatarContainer
            className="absolute inset-0 scale-[1.5] origin-center"
            onAvatarReady={handleAvatarReady}
            onMuteToggle={handleMuteToggle}
            onSpeedChange={handleSpeedChange}
          />

          {/* Name overlay on dark side */}
          <div className="absolute bottom-8 left-8 lg:bottom-12 lg:left-12 z-10">
            <h1 className="text-3xl sm:text-4xl lg:text-6xl font-medium tracking-[-3px] lg:tracking-[-5px] text-foreground-light leading-[0.95]">
              YOUR
              <br />
              NAME
            </h1>
            <p className="mt-2 text-sm font-medium tracking-[2px] uppercase text-foreground-light/60">
              Your Title Here
            </p>
          </div>
        </div>

        {/* Right: Chat area */}
        <div className="flex flex-col px-6 py-8 lg:px-12 h-[65vh] sm:h-[60vh] lg:h-full safe-area-bottom overflow-hidden">
          {!chatStarted ? (
            /* Landing state with CTAs */
            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="w-full max-w-md text-center lg:text-left">
                <h1 className="text-3xl sm:text-4xl lg:text-6xl font-medium tracking-[-3px] lg:tracking-[-5px] text-foreground leading-[0.95] uppercase">
                  Chat with my
                  <br />
                  <span className="text-muted-dark">Digital Twin</span>
                </h1>

                <p className="mt-4 text-lg sm:text-xl font-medium tracking-[-1px] text-foreground/80 leading-snug">
                  Ask me anything about my experience, projects, or design
                  philosophy.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center lg:justify-start sm:gap-4">
                  <Button
                    onClick={handleStartChat}
                    className="rounded-full bg-background-dark px-6 py-3 text-sm font-medium text-foreground-light hover:bg-background-dark/90 h-auto"
                  >
                    Start a Conversation
                  </Button>
                  <Button
                    onClick={onAnalyzeJD}
                    variant="outline"
                    className="rounded-full border-border px-6 py-3 text-sm font-medium hover:bg-surface h-auto"
                  >
                    Check Role Fit
                  </Button>
                </div>

                <p className="mt-3 text-xs text-muted-dark">
                  Paste a job description in the Check Role Fit modal to see how my experience aligns with your role.
                </p>

                {/* Skill tags */}
                <div className="mt-3 flex flex-wrap gap-2 justify-center lg:justify-start">
                  {[
                    "Product Design",
                    "UI/UX",
                    "React",
                    "TypeScript",
                    "Design Systems",
                    "AI/ML",
                  ].map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-dark"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Chat panel */
            <ChatPanel
              inputRef={chatInputRef}
              initialMessage={initialMessage}
              onSentence={handleSentence}
              isSpeaking={isSpeaking}
              persona={persona}
              onAnalyzeJD={onAnalyzeJD}
              onThinkingChange={handleThinkingChange}
            />
          )}
        </div>
      </div>
    </section>
  );
}
