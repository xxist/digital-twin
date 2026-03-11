"use client";

import { CheckCircle2, AlertTriangle, Search, Copy, MessageSquare, Folder } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScoreBar } from "./score-bar";
import type { JDAnalysis } from "@/types/jd-analysis";
import { useState } from "react";

interface FitScoreCardProps {
  analysis: JDAnalysis;
  onContinueConversation: (context: string) => void;
}

// UPDATE: Map project names mentioned by the AI to portfolio URLs
const PROJECT_LINKS: Record<string, string> = {
  "Project Alpha": "#",
  "Project Beta": "#",
  "Project Gamma": "#",
};

function getProjectLink(name: string): string | null {
  for (const [key, url] of Object.entries(PROJECT_LINKS)) {
    if (name.toLowerCase().includes(key.toLowerCase())) {
      return url;
    }
  }
  return null;
}

export function FitScoreCard({ analysis, onContinueConversation }: FitScoreCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyReport = () => {
    const report = formatReport(analysis);
    navigator.clipboard.writeText(report).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleContinue = () => {
    const context = `I just analyzed a job description and got a ${analysis.fitScore}/100 fit score. Here's the summary: ${analysis.summary}. Can we discuss how I might be a great fit for this role?`;
    onContinueConversation(context);
  };

  const isTroll = analysis.excitementLevel === "lol" || (analysis.companyMatch === "troll");
  const isDream = analysis.excitementLevel === "dream_role" || analysis.companyMatch === "dream_company";

  return (
    <div className="space-y-6">
      {/* Score */}
      <ScoreBar
        score={analysis.fitScore}
        excitementLevel={analysis.excitementLevel}
        companyMatch={analysis.companyMatch}
      />

      {/* Role / Company title */}
      {(analysis.roleTitle || analysis.company) && (
        <div className="text-center -mt-2">
          <h3 className="text-base font-semibold tracking-[-0.5px] text-foreground">
            {analysis.roleTitle}
          </h3>
          {analysis.company && (
            <p className="text-sm text-muted-dark">{analysis.company}</p>
          )}
        </div>
      )}

      {/* Summary */}
      <p className="text-sm leading-relaxed text-foreground">
        {analysis.summary}
      </p>

      {/* Personal Take */}
      {analysis.personalTake && (
        <div className={`rounded-[12px] border p-4 ${
          isDream
            ? "border-accent-yellow/50 bg-accent-yellow/10"
            : isTroll
              ? "border-red-200 bg-red-50"
              : "border-accent-yellow/30 bg-accent-yellow/5"
        }`}>
          <p className="text-xs font-medium uppercase tracking-[1px] text-muted-dark mb-2">
            {isTroll ? "Honest Take" : isDream ? "\u2728 My Take" : "My Take"}
          </p>
          <p className="text-sm leading-relaxed italic text-foreground">
            &ldquo;{analysis.personalTake}&rdquo;
          </p>
        </div>
      )}

      {/* Top Matched Projects */}
      {analysis.topMatchedProjects && analysis.topMatchedProjects.length > 0 && !isTroll && (
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Folder className="h-4 w-4 text-muted-dark" />
            <span className="text-xs font-medium uppercase tracking-[1px] text-muted-dark">
              Relevant Portfolio Projects
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {analysis.topMatchedProjects.map((project) => {
              const link = getProjectLink(project);
              return link ? (
                <a
                  key={project}
                  href={`https://${link}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/50 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-surface hover:border-muted-dark"
                >
                  {project}
                  <span className="text-muted-dark">&rarr;</span>
                </a>
              ) : (
                <span
                  key={project}
                  className="inline-flex items-center rounded-full border border-border bg-surface/50 px-3 py-1 text-xs font-medium text-foreground"
                >
                  {project}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Strengths */}
      {analysis.strengths && analysis.strengths.length > 0 && (
        <Section title="Strong Matches" icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}>
          {analysis.strengths.map((s, i) => (
            <ListItem key={i}>
              <span className="font-medium">{typeof s === "string" ? s : s.point}</span>
              {typeof s !== "string" && s.evidence && (
                <span className="text-muted-dark"> &mdash; {s.evidence}</span>
              )}
            </ListItem>
          ))}
        </Section>
      )}

      {/* Partial Matches */}
      {analysis.partialMatches && analysis.partialMatches.length > 0 && (
        <Section title="Partial Matches" icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}>
          {analysis.partialMatches.map((p, i) => (
            <ListItem key={i}>
              <span className="font-medium">{p.point}</span>
              {p.context && (
                <span className="text-muted-dark"> &mdash; {p.context}</span>
              )}
            </ListItem>
          ))}
        </Section>
      )}

      {/* Gaps */}
      {analysis.gaps && analysis.gaps.length > 0 && (
        <Section title={isTroll ? "Minor Obstacles" : "Gaps to Address"} icon={<Search className="h-4 w-4 text-red-500" />}>
          {analysis.gaps.map((g, i) => (
            <ListItem key={i}>
              <span className="font-medium">{typeof g === "string" ? g : g.point}</span>
              {typeof g !== "string" && g.mitigation && (
                <span className="text-muted-dark"> &mdash; {g.mitigation}</span>
              )}
            </ListItem>
          ))}
        </Section>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-2 pt-2 sm:flex-row">
        <Button
          onClick={handleContinue}
          className="flex-1 rounded-full bg-background-dark text-foreground-light hover:bg-background-dark/90 h-auto py-2.5"
        >
          <MessageSquare className="mr-2 h-4 w-4" />
          {isTroll ? "Discuss This Career Pivot" : "Continue Conversation"}
        </Button>
        <Button
          onClick={handleCopyReport}
          variant="outline"
          className="flex-1 rounded-full h-auto py-2.5"
        >
          <Copy className="mr-2 h-4 w-4" />
          {copied ? "Copied!" : "Copy Report"}
        </Button>
      </div>
    </div>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        {icon}
        <span className="text-xs font-medium uppercase tracking-[1px] text-muted-dark">
          {title}
        </span>
      </div>
      <ul className="space-y-1.5">{children}</ul>
    </div>
  );
}

function ListItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="text-sm leading-relaxed pl-6 relative before:content-[''] before:absolute before:left-1 before:top-2 before:h-1.5 before:w-1.5 before:rounded-full before:bg-muted">
      {children}
    </li>
  );
}

function formatReport(analysis: JDAnalysis): string {
  const lines: string[] = [
    `Fit Score: ${analysis.fitScore}/100`,
    "",
    analysis.summary,
    "",
  ];

  if (analysis.personalTake) {
    lines.push(`My Take: "${analysis.personalTake}"`, "");
  }

  if (analysis.topMatchedProjects?.length) {
    lines.push(`Relevant Projects: ${analysis.topMatchedProjects.join(", ")}`, "");
  }

  if (analysis.strengths?.length) {
    lines.push("Strong Matches:");
    analysis.strengths.forEach((s) => {
      const point = typeof s === "string" ? s : s.point;
      const evidence = typeof s !== "string" ? s.evidence : "";
      lines.push(`  + ${point}${evidence ? ` — ${evidence}` : ""}`);
    });
    lines.push("");
  }

  if (analysis.partialMatches?.length) {
    lines.push("Partial Matches:");
    analysis.partialMatches.forEach((p) => {
      lines.push(`  ~ ${p.point}${p.context ? ` — ${p.context}` : ""}`);
    });
    lines.push("");
  }

  if (analysis.gaps?.length) {
    lines.push("Gaps:");
    analysis.gaps.forEach((g) => {
      const point = typeof g === "string" ? g : g.point;
      const mitigation = typeof g !== "string" ? g.mitigation : "";
      lines.push(`  - ${point}${mitigation ? ` — ${mitigation}` : ""}`);
    });
    lines.push("");
  }

  if (analysis.recommendations?.length) {
    lines.push("Recommendations:");
    analysis.recommendations.forEach((r) => lines.push(`  * ${r}`));
  }

  return lines.join("\n");
}
