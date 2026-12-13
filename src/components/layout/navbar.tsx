"use client";

import Link from "next/link";
import { Heart, Menu, Search } from "lucide-react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import Image from "next/image";

const ThemeToggle = dynamic(() => import("@/components/layout/theme-toggle").then((mod) => mod.ThemeToggle), {
  ssr: false,
  loading: () => <div className="size-9" aria-hidden="true" />,
});

const CommandPalette = dynamic(
  () => import("@/components/layout/command-palette").then((mod) => mod.CommandPalette),
  { ssr: false },
);

export function Navbar() {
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
    { href: "/", label: "Pricing calculator" },
    { href: "/compare", label: "Compare models" },
  ];
  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/" || pathname.startsWith("/pricing/") || pathname.startsWith("/models/")
      : pathname === href;

  return (
    <>
      {hasOpenedCommand && <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />}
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
          <nav className="ml-5 xl:ml-10 hidden h-full items-center gap-5 xl:gap-7 text-sm md:flex">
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
          </nav>
          <div className="ml-auto flex items-center gap-0.5 sm:gap-2">
            <button
              onClick={openCommandPalette}
              className="flex h-9 items-center gap-2 px-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Find a model"
            >
              <Search size={18} />
              <span className="hidden lg:inline text-sm">Find a model</span>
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
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open navigation menu" className="md:hidden">
                  <Menu />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-52 rounded-xl p-1.5">
                {[...primary, { href: "/partners", label: "Sponsorship" }].map(({ href, label }) => (
                  <DropdownMenuItem key={href} asChild>
                    <Link className="py-2" href={href}>
                      {label}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
    </>
  );
}
