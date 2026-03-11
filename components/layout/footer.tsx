import Link from "next/link";
import { Linkedin, Mail, Github } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background-dark text-foreground-light">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
        <div className="flex items-center gap-2 text-sm font-medium tracking-[-0.5px]">
          <span className="opacity-60">&copy; {new Date().getFullYear()}</span>
          <Link
            href="#"
            className="transition-opacity hover:opacity-80"
          >
            {/* UPDATE: Your name */}
            Your Name
          </Link>
          <span className="opacity-40">·</span>
          <span className="opacity-40 text-xs">AI Digital Twin</span>
        </div>

        <div className="flex items-center gap-3">
          {/* UPDATE: Your social links */}
          <Link
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"
            aria-label="LinkedIn"
          >
            <Linkedin className="h-4 w-4" />
          </Link>
          <Link
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"
            aria-label="GitHub"
          >
            <Github className="h-4 w-4" />
          </Link>
          <Link
            href="mailto:hello@example.com"
            className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/10"
            aria-label="Email"
          >
            <Mail className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </footer>
  );
}
