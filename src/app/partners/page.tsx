import { pageMetadata } from "@/lib/site";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChartNoAxesColumn, Mail, MousePointerClick } from "lucide-react";
import { RegistryWave } from "@/components/registry-wave";

const title = "Sponsor the LLM cost calculator";
const description =
  "Reach developers comparing API costs. Enquire about a 30-day sponsorship across LLM Registry’s calculator and provider pricing pages.";
export const metadata = pageMetadata(title, description, "/partners");

const email = "admin@llm-registry.com";
const enquiry =
  "mailto:" +
  email +
  "?subject=Calculator%20sponsorship&body=" +
  encodeURIComponent("Product name\n\nLanding page\n\nPreferred 30-day window\n\nWho is this for?\n");

export default function Partners() {
  return (
    <article className="pb-8">
      <header className="relative isolate py-5 sm:py-10">
        <div className="absolute inset-0 hidden md:block -z-10">
          <RegistryWave />
        </div>
        <Link href="/" className="text-sm font-medium text-primary">
          ← Cost calculator
        </Link>
        <h1 className="text-4xl sm:text-5xl lg:text-[56px] mt-5 leading-[1.06] font-[650] tracking-[-0.06em]">
          Sponsor the
          <br />
          cost calculator<span className="text-primary">.</span>
        </h1>
      </header>
      <div className="grid md:grid-cols-[1.3fr_1fr] items-start gap-9 md:gap-16 mt-5">
        <section>
          <h2 className="text-2xl font-semibold tracking-tight">Reach developers choosing an AI provider</h2>
          <p className="mt-3 mb-8 text-muted-foreground leading-7">
            Introduce your infrastructure, inference service or developer tool while teams are estimating
            their monthly API bill.
          </p>
          {(
            [
              [
                CalendarDays,
                "One sponsor for 30 days",
                "Your company name and link appear directly below the calculator on the homepage and each provider pricing page.",
              ],
              [
                MousePointerClick,
                "Track referrals",
                "We tag the link with campaign parameters so you can measure visits and signups in your analytics. Traffic and conversions vary.",
              ],
              [
                ChartNoAxesColumn,
                "Independent rankings",
                "We label every paid link. Sponsors have no influence on model selection, prices or benchmarks.",
              ],
            ] as const
          ).map(([Icon, heading, body]) => (
            <div key={heading} className="flex gap-4 py-5 border-t">
              <Icon className="mt-0.5 shrink-0 text-primary" size={20} />
              <div>
                <h3 className="font-semibold">{heading}</h3>
                <p className="mt-1 leading-6 text-sm text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </section>
        <section className="surface-card rounded-2xl p-6 sm:p-8">
          <p className="text-sm text-muted-foreground">Placement preview</p>
          <div className="rounded-xl border mt-3 mb-8 bg-background flex items-center justify-center gap-1 text-sm py-5">
            Sponsored by Your company <ArrowUpRight size={16} />
          </div>
          <h2 className="text-xl font-semibold tracking-tight">Check dates and pricing</h2>
          <p className="text-sm leading-6 text-muted-foreground mt-2">
            Send your product, landing page and preferred dates. We’ll confirm availability and quote a flat
            fee before booking.
          </p>
          <a
            href={enquiry}
            className="mt-6 flex gap-2 items-center justify-center bg-primary text-primary-foreground rounded-lg px-3 py-3 text-sm font-semibold"
          >
            <Mail size={16} />
            Enquire about sponsorship
          </a>
          <p className="text-center text-sm text-muted-foreground mt-3 select-all">{email}</p>
        </section>
      </div>
    </article>
  );
}
