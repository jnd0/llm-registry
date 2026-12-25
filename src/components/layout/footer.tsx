import Link from "next/link";
import { Github } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-8 py-7 flex flex-wrap items-center justify-between gap-5 text-sm text-muted-foreground">
        <span>© {new Date().getFullYear()} LLM Registry</span>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-3 text-[13px] [&_a:hover]:text-primary">
          <Link href="/best-for">Best LLM by use case</Link>
          <Link href="/best-coding-model-under-100">Coding models up to $100</Link>
          <Link href="/benchmarks">Benchmarks</Link>
          <a href="https://github.com/jnd0/llm-registry/issues/new?title=Data%20correction">
            Report a data issue
          </a>
          <Link href="/leaderboard" prefetch={false}>
            Leaderboard
          </Link>
          <a href="https://github.com/jnd0/llm-registry" className="inline-flex items-center gap-1.5">
            <Github size={15} />
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
