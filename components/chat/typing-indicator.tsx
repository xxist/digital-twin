import { cn } from "@/lib/utils";

interface TypingIndicatorProps {
  label?: string;
}

export function TypingIndicator({
  label = "Thinking...",
}: TypingIndicatorProps) {
  return (
    <div className="flex items-center gap-2 px-1 py-2">
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn(
              "h-2 w-2 rounded-full bg-muted-dark",
              "animate-[pulse_1.4s_ease-in-out_infinite]"
            )}
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
      <span className="text-xs text-muted-dark">{label}</span>
    </div>
  );
}
