"use client";

import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FitScoreCard } from "./fit-score-card";
import { CONFIG } from "@/lib/constants";
import type { JDAnalysis } from "@/types/jd-analysis";
import { FileText, Loader2 } from "lucide-react";
import dynamic from "next/dynamic";

const DotLottieReact = dynamic(
  () => import("@lottiefiles/dotlottie-react").then((m) => m.DotLottieReact),
  { ssr: false }
);

interface JDModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onContinueConversation: (context: string) => void;
  onAnalysisComplete?: (analysis: JDAnalysis) => void;
}

type AnalysisStep = "input" | "analyzing" | "result" | "error";

const PROGRESS_STEPS = [
  "Reading the job description...",
  "Matching against my experience...",
  "Generating fit analysis...",
];

export function JDModal({ open, onOpenChange, onContinueConversation, onAnalysisComplete }: JDModalProps) {
  const [jobDescription, setJobDescription] = useState("");
  const [step, setStep] = useState<AnalysisStep>("input");
  const [progressIndex, setProgressIndex] = useState(0);
  const [analysis, setAnalysis] = useState<JDAnalysis | null>(null);
  const [error, setError] = useState("");

  const reset = useCallback(() => {
    setJobDescription("");
    setStep("input");
    setProgressIndex(0);
    setAnalysis(null);
    setError("");
  }, []);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      // Reset state when closing
      reset();
    }
    onOpenChange(nextOpen);
  };

  const handleAnalyze = async () => {
    if (!jobDescription.trim()) return;

    setStep("analyzing");
    setProgressIndex(0);

    // Simulate progress steps
    const timer1 = setTimeout(() => setProgressIndex(1), 1500);
    const timer2 = setTimeout(() => setProgressIndex(2), 3500);

    try {
      const response = await fetch("/api/analyze-jd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription: jobDescription.trim() }),
      });

      clearTimeout(timer1);
      clearTimeout(timer2);

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${response.status})`);
      }

      const data: JDAnalysis = await response.json();
      setAnalysis(data);
      setStep("result");
      onAnalysisComplete?.(data);
    } catch (err) {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setError((err as Error).message || "Something went wrong.");
      setStep("error");
    }
  };

  const handleContinue = (context: string) => {
    handleOpenChange(false);
    onContinueConversation(context);
  };

  const charCount = jobDescription.length;
  const charPercent = (charCount / CONFIG.MAX_JD_LENGTH) * 100;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 tracking-[-1px]">
            <FileText className="h-5 w-5" />
            {step === "result" ? "Fit Analysis" : "Analyze a Job Description"}
          </DialogTitle>
          {step === "input" && (
            <DialogDescription>
              Paste a job description below to see how my experience aligns with the role.
            </DialogDescription>
          )}
        </DialogHeader>

        {/* Input step */}
        {step === "input" && (
          <div className="space-y-4">
            <div className="relative">
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value.slice(0, CONFIG.MAX_JD_LENGTH))}
                placeholder="Paste the full job description here..."
                className="min-h-[200px] w-full resize-none rounded-[12px] border border-input bg-transparent px-4 py-3 text-sm leading-relaxed placeholder:text-muted focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                autoFocus
              />
              {charPercent > 80 && (
                <span className={`absolute bottom-3 right-3 text-xs ${charPercent > 95 ? "text-red-500" : "text-muted-dark"}`}>
                  {charCount.toLocaleString()}/{CONFIG.MAX_JD_LENGTH.toLocaleString()}
                </span>
              )}
            </div>
            <Button
              onClick={handleAnalyze}
              disabled={!jobDescription.trim()}
              className="w-full rounded-full bg-background-dark text-foreground-light hover:bg-background-dark/90 h-auto py-3"
            >
              Analyze Fit
            </Button>
          </div>
        )}

        {/* Analyzing step */}
        {step === "analyzing" && (
          <div className="relative flex flex-col items-center justify-center py-12 gap-6 overflow-hidden">
            {/* Lottie rocket background */}
            <div className="absolute inset-0 flex items-center justify-center opacity-15 pointer-events-none">
              <DotLottieReact
                src="/rocket-launch.lottie"
                loop
                autoplay
                style={{ width: 280, height: 280 }}
              />
            </div>

            {/* Existing spinner + progress text */}
            <div className="relative z-10 flex flex-col items-center gap-6">
              <Loader2 className="h-8 w-8 animate-spin text-muted-dark" />
              <div className="space-y-2 text-center">
                {PROGRESS_STEPS.map((label, i) => (
                  <p
                    key={label}
                    className={`text-sm transition-opacity duration-500 ${
                      i <= progressIndex ? "opacity-100" : "opacity-30"
                    } ${i === progressIndex ? "text-foreground font-medium" : "text-muted-dark"}`}
                  >
                    {i < progressIndex ? "\u2713" : i === progressIndex ? "\u2022" : "\u25CB"}{" "}
                    {label}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Result step */}
        {step === "result" && analysis && (
          <FitScoreCard
            analysis={analysis}
            onContinueConversation={handleContinue}
          />
        )}

        {/* Error step */}
        {step === "error" && (
          <div className="flex flex-col items-center gap-4 py-8">
            <p className="text-sm text-destructive">{error}</p>
            <div className="flex gap-2">
              <Button
                onClick={() => setStep("input")}
                variant="outline"
                className="rounded-full"
              >
                Try Again
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
