import { icons } from "@iconify-json/logos";
import { providers } from "@/lib/pricing";
import { CostExplorer } from "@/components/cost-explorer";
import Link from "next/link";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import prices from "@/data/prices.json";
import { siteUrl } from "@/lib/site";

const title = "LLM API pricing and cost calculator";
const description =
  "Compare input and output prices, estimate your monthly token bill and explore LLM benchmarks.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: siteUrl },
  twitter: { title, description },
};

function sponsorPlacement() {
  const name = process.env.CALCULATOR_SPONSOR_NAME?.trim();
  const href = process.env.CALCULATOR_SPONSOR_URL;
  if (!name || !href) return null;
  const url = new URL(href);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("Expected a public HTTPS sponsor URL");
  url.searchParams.set("utm_source", "llm-registry");
  url.searchParams.set("utm_medium", "sponsored");
  url.searchParams.set("utm_campaign", "calculator");
  return { name, url: url.href };
}

export default function Home() {
  const logos = Object.fromEntries(
    Object.entries(providers).map(([key, { logo }]) => {
      const icon = icons.icons[logo];
      return [
        key,
        icon
          ? "data:image/svg+xml," +
            encodeURIComponent(
              `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.width ?? icons.width ?? 16} ${icon.height ?? icons.height ?? 16}">${icon.body}</svg>`,
            )
          : "",
      ];
    }),
  );
  return (
    <div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.055em]">Model pricing</h1>
          <p className="mt-2 text-[15px] text-muted-foreground">
            Estimate your monthly API bill across {prices.rates.length} models from{" "}
            {Object.keys(providers).length} providers.
          </p>
        </div>
        <a
          className="flex gap-2 items-center text-xs text-muted-foreground hover:text-primary"
          href={prices.source}
        >
          <CalendarDays size={15} />
          Rates checked{" "}
          {new Date(prices.checked).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          })}
          <ArrowUpRight size={14} />
        </a>
      </div>
      <CostExplorer logos={logos} sponsor={sponsorPlacement()} />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>
          Text rates from{" "}
          <a className="underline" href="https://models.dev">
            models.dev
          </a>{" "}
          ·{" "}
          <a className="underline" href="/models-dev-license.txt">
            MIT license
          </a>
        </p>
        <Link className="text-primary font-medium" href="/leaderboard">
          View benchmark rankings →
        </Link>
      </div>
    </div>
  );
}
