"use client";

import { ArrowUpRight } from "lucide-react";

interface ProjectLinkCardProps {
  name: string;
  description?: string;
  url: string;
}

export function ProjectLinkCard({ name, description, url }: ProjectLinkCardProps) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center justify-between gap-3 rounded-[12px] border border-border-dark bg-background-dark px-4 py-3 transition-colors hover:border-accent-yellow/50"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground-light truncate">
          {name}
        </p>
        {description && (
          <p className="text-xs text-foreground-light/50 truncate mt-0.5">
            {description}
          </p>
        )}
      </div>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border-dark text-foreground-light/40 transition-colors group-hover:border-accent-yellow group-hover:text-accent-yellow">
        <ArrowUpRight className="h-3 w-3" />
      </span>
    </a>
  );
}
