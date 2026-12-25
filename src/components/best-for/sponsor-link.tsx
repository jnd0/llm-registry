"use client";

import { trackAction } from "@/lib/track-action";

export function SponsorLink({ name, url }: { name: string; url: string }) {
  return (
    <aside className="mt-8 rounded-xl border bg-card px-5 py-4 text-sm">
      <p className="text-muted-foreground">
        Sponsored by{" "}
        <a
          className="font-medium text-foreground underline underline-offset-2"
          href={url}
          rel="sponsored noopener"
          target="_blank"
          onClick={() => trackAction("sponsor")}
        >
          {name}
        </a>
        . Sponsors cannot change the ranking or the picks.
      </p>
    </aside>
  );
}
