"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { ExcitementLevel, CompanyMatch } from "@/types/jd-analysis";

interface ScoreBarProps {
  score: number;
  animate?: boolean;
  excitementLevel?: ExcitementLevel;
  companyMatch?: CompanyMatch;
}

function getScoreColor(score: number): string {
  if (score >= 70) return "bg-emerald-500";
  if (score >= 40) return "bg-amber-500";
  return "bg-red-500";
}

function getScoreLabel(score: number, excitementLevel?: ExcitementLevel): string {
  if (excitementLevel === "lol") return "Nice Try";
  if (excitementLevel === "dream_role") return "Dream Role";
  if (score >= 85) return "Exceptional Fit";
  if (score >= 70) return "Strong Fit";
  if (score >= 50) return "Moderate Fit";
  if (score >= 30) return "Partial Fit";
  if (score >= 15) return "Low Fit";
  return "Creative Interpretation";
}

function getExcitementEmoji(level?: ExcitementLevel): string {
  switch (level) {
    case "dream_role": return "\u2728";
    case "very_interested": return "\uD83D\uDD25";
    case "interested": return "\uD83D\uDC4D";
    case "open_to_it": return "\uD83E\uDD14";
    case "not_ideal": return "\uD83D\uDE10";
    case "hard_pass": return "\u274C";
    case "lol": return "\uD83D\uDE02";
    default: return "";
  }
}

function getCompanyBadge(match?: CompanyMatch): { label: string; className: string } | null {
  switch (match) {
    case "dream_company":
      return { label: "Dream Company", className: "bg-accent-yellow text-background-dark" };
    case "top_industry":
      return { label: "Top Industry", className: "bg-emerald-100 text-emerald-800" };
    case "troll":
      return { label: "Bold Choice", className: "bg-red-100 text-red-700" };
    default:
      return null;
  }
}

export function ScoreBar({ score, animate = true, excitementLevel, companyMatch }: ScoreBarProps) {
  const [displayScore, setDisplayScore] = useState(animate ? 0 : score);
  const [barWidth, setBarWidth] = useState(animate ? 0 : score);

  useEffect(() => {
    if (!animate) {
      setDisplayScore(score);
      setBarWidth(score);
      return;
    }

    const barTimer = setTimeout(() => setBarWidth(score), 100);

    const duration = 1200;
    const steps = 30;
    const increment = score / steps;
    let current = 0;
    const interval = setInterval(() => {
      current += increment;
      if (current >= score) {
        setDisplayScore(score);
        clearInterval(interval);
      } else {
        setDisplayScore(Math.round(current));
      }
    }, duration / steps);

    return () => {
      clearTimeout(barTimer);
      clearInterval(interval);
    };
  }, [score, animate]);

  const badge = getCompanyBadge(companyMatch);
  const emoji = getExcitementEmoji(excitementLevel);

  return (
    <div className="space-y-3">
      {/* Badge row */}
      {badge && (
        <div className="flex items-center gap-2">
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[1px]", badge.className)}>
            {emoji && <span>{emoji}</span>}
            {badge.label}
          </span>
        </div>
      )}

      {/* Score display */}
      <div className="flex items-end justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-4xl font-medium tracking-[-3px]">
            {displayScore}
          </span>
          <span className="text-sm text-muted-dark">/100</span>
          {emoji && !badge && (
            <span className="text-lg ml-1">{emoji}</span>
          )}
        </div>
        <span
          className={cn(
            "text-xs font-medium uppercase tracking-[1px]",
            excitementLevel === "lol"
              ? "text-red-500"
              : excitementLevel === "dream_role"
                ? "text-amber-600"
                : score >= 70
                  ? "text-emerald-600"
                  : score >= 40
                    ? "text-amber-600"
                    : "text-red-600"
          )}
        >
          {getScoreLabel(score, excitementLevel)}
        </span>
      </div>

      {/* Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-1000 ease-out",
            excitementLevel === "dream_role"
              ? "bg-accent-yellow"
              : excitementLevel === "lol"
                ? "bg-red-400"
                : getScoreColor(score)
          )}
          style={{ width: `${barWidth}%` }}
        />
      </div>
    </div>
  );
}
