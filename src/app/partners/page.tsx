import Link from "next/link";
import { pageMetadata } from "@/lib/site";

export const metadata = {
  ...pageMetadata("Partnerships", "Sponsorships are currently paused.", "/partners"),
  robots: { index: false, follow: true },
};

export default function Partners() {
  return (
    <article className="space-y-4 py-8">
      <h1 className="text-4xl font-semibold tracking-tight">Partnerships</h1>
      <p>We’re focusing on benchmark coverage and API pricing. Sponsorships are paused.</p>
      <Link href="/benchmarks" className="inline-block text-primary">Explore benchmarks →</Link>
    </article>
  );
}
