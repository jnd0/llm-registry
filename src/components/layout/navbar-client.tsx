"use client";

import Link from "next/link";
import { ChevronDown, Heart, Menu, Search } from "lucide-react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { Benchmark, Model } from "@/types";
import { domainDefinitions, domainToSlug } from "@/lib/domains";

const ThemeToggle = dynamic(() => import("@/components/layout/theme-toggle").then((mod) => mod.ThemeToggle), {
  ssr: false,
  loading: () => <div className="size-9" aria-hidden="true" />,
});

const CommandPalette = dynamic(
  () => import("@/components/layout/command-palette").then((mod) => mod.CommandPalette),
  { ssr: false },
);

interface NavbarClientProps {
  models: Pick<Model, "id" | "name" | "provider" | "isOpenSource">[];
  benchmarks: Pick<Benchmark, "id" | "name" | "category">[];
}

export function NavbarClient({ models, benchmarks }: NavbarClientProps) {
  const pathname = usePathname();
  const [commandOpen, setCommandOpen] = useState(false);
  const [hasOpenedCommand, setHasOpenedCommand] = useState(false);

  const openCommandPalette = useCallback(() => {
    setHasOpenedCommand(true);
    setCommandOpen(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openCommandPalette();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openCommandPalette]);
  const primary = [
    { href: "/", label: "Calculator" },
    { href: "/leaderboard", label: "Leaderboard" },
    { href: "/benchmarks", label: "Benchmarks" },
    { href: "/compare", label: "Compare" },
  ];
  const resources = [
    { href: "/explore", label: "Price vs. performance" },
    { href: "/api-docs", label: "API docs" },
    { href: "/about", label: "Methodology" },
    { href: "/partners", label: "Sponsorship" },
    { href: "https://github.com/jnd0/llm-registry", label: "GitHub" },
  ];
  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/" || pathname.startsWith("/pricing/")
      : pathname === href || pathname.startsWith(href + "/");

  function menu(mobile: boolean) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {mobile ? (
            <Button variant="ghost" size="icon" aria-label="Open navigation menu" className="lg:hidden">
              <Menu />
            </Button>
          ) : (
            <button className="hidden items-center gap-1 font-medium text-muted-foreground hover:text-foreground lg:flex">
              Resources <ChevronDown size={14} />
            </button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56 rounded-xl p-1.5">
          {(mobile ? [...primary, ...resources] : resources).map(({ href, label }) => (
            <DropdownMenuItem key={href} asChild>
              <Link className="py-2" href={href}>
                {label}
              </Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">Benchmark domains</DropdownMenuLabel>
          {domainDefinitions.map((domain) => (
            <DropdownMenuItem key={domain.id} asChild>
              <Link href={`/domain/${domainToSlug(domain.id)}`}>{domain.label}</Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }
  return (
    <>
      {hasOpenedCommand && (
        <CommandPalette
          open={commandOpen}
          onOpenChange={setCommandOpen}
          models={models}
          benchmarks={benchmarks}
        />
      )}
      <header className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1240px] flex h-16 sm:h-[70px] items-center gap-3 px-4 sm:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 text-[19px] sm:text-[21px] font-bold tracking-[-0.05em]"
          >
            <Image
              src="/registry.svg"
              width={32}
              height={32}
              alt=""
              className="size-7 sm:size-8 dark:brightness-150"
            />{" "}
            LLM Registry
          </Link>
          <nav className="ml-5 xl:ml-10 hidden h-full items-center gap-5 xl:gap-7 text-sm lg:flex">
            {primary.map(({ href, label }) => (
              <Link
                href={href}
                key={href}
                aria-current={isActive(href) ? "page" : undefined}
                className="flex h-full items-center font-medium text-muted-foreground hover:text-foreground aria-[current=page]:text-primary aria-[current=page]:font-semibold aria-[current=page]:shadow-[inset_0_-2px_var(--primary)]"
              >
                {label}
              </Link>
            ))}
            {menu(false)}
          </nav>
          <div className="ml-auto flex items-center gap-0.5 sm:gap-2">
            <button
              onClick={openCommandPalette}
              className="flex h-9 items-center gap-2 px-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Open search"
            >
              <Search size={18} />
              <kbd className="hidden xl:inline-flex rounded border bg-background px-1.5 py-0.5 text-xs">
                ⌘K
              </kbd>
            </button>
            <ThemeToggle />
            <Link
              href="/partners"
              className="hidden sm:inline-flex items-center h-9 gap-2 ml-2 rounded-lg border bg-card px-3 text-[13px] font-semibold shadow-xs hover:bg-muted"
            >
              <Heart size={15} className="text-primary" /> Sponsor
            </Link>
            {menu(true)}
          </div>
        </div>
      </header>
    </>
  );
}
