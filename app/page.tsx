"use client";

import { useRef, useState, useCallback, Suspense } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { HeroSection } from "@/components/layout/hero-section";
import { OfflineBanner } from "@/components/shared/offline-banner";
import { SplashScreen } from "@/components/shared/splash-screen";
import { getRandomPersona } from "@/lib/personas";
import { trackEvent } from "@/lib/analytics";
import type { JDAnalysis } from "@/types/jd-analysis";

const JDModal = dynamic(
  () => import("@/components/jd-analyzer/jd-modal").then((mod) => mod.JDModal),
  { ssr: false }
);

function HomeContent() {
  const searchParams = useSearchParams();
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  const [jdModalOpen, setJdModalOpen] = useState(false);
  const [pendingJDContext, setPendingJDContext] = useState<string | null>(null);
  const jdSpeechRef = useRef<((text: string) => void) | null>(null);

  // Persona: read from URL param or assign randomly
  const [persona] = useState<string>(() => {
    const param = searchParams.get("persona");
    const selected = param || getRandomPersona();
    trackEvent("persona_assigned", { persona: selected, source: param ? "url" : "random" });
    return selected;
  });

  const handleAnalyzeJD = useCallback(() => {
    setJdModalOpen(true);
  }, []);

  const handleContinueConversation = useCallback((context: string) => {
    setPendingJDContext(context);
  }, []);

  const handleAnalysisComplete = useCallback((analysis: JDAnalysis) => {
    if (analysis.personalTake && jdSpeechRef.current) {
      jdSpeechRef.current(analysis.personalTake);
    }
  }, []);

  const consumePendingContext = useCallback(() => {
    const ctx = pendingJDContext;
    setPendingJDContext(null);
    return ctx;
  }, [pendingJDContext]);

  return (
    <>
      <OfflineBanner />
      <HeroSection
        chatInputRef={chatInputRef}
        onAnalyzeJD={handleAnalyzeJD}
        pendingJDContext={pendingJDContext}
        onConsumePendingContext={consumePendingContext}
        onSpeechRef={(fn) => { jdSpeechRef.current = fn; }}
        persona={persona}
      />
      <JDModal
        open={jdModalOpen}
        onOpenChange={setJdModalOpen}
        onContinueConversation={handleContinueConversation}
        onAnalysisComplete={handleAnalysisComplete}
      />
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<SplashScreen />}>
      <HomeContent />
    </Suspense>
  );
}
