"use client";

import { cn } from "@/lib/utils";

const EXAMPLE_QUESTIONS = [
  "Hi! I'd like to learn more about you.",
  "What's your design philosophy?",
  "Tell me about your most impactful project.",
  "How do you approach design systems?",
  "What's your experience with AI in design?",
  "How do you bridge design and engineering?",
];

interface ExampleQuestionsProps {
  onSelect: (question: string) => void;
  visible: boolean;
}

export function ExampleQuestions({ onSelect, visible }: ExampleQuestionsProps) {
  if (!visible) return null;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 transition-opacity duration-500",
        visible ? "opacity-100" : "opacity-0"
      )}
    >
      <p className="text-xs font-medium text-muted-dark uppercase tracking-[1px]">
        Try asking
      </p>
      <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
        {EXAMPLE_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => onSelect(q)}
            className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface hover:border-muted-dark"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

export { EXAMPLE_QUESTIONS };
