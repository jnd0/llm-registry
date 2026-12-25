import { pageMetadata } from "@/lib/site";
import { notFound } from "next/navigation";
import { PricingPage } from "@/components/pricing-page";
import { providers } from "@/lib/pricing";
import prices from "@/data/prices.json";

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(providers).map((provider) => ({ provider }));
type Props = { params: Promise<{ provider: string }> };

export async function generateMetadata({ params }: Props) {
  const { provider } = await params;
  if (!Object.hasOwn(providers, provider)) notFound();
  const name = providers[provider].name;
  const count = prices.rates.filter((r) => r.provider === provider).length;
  const title = name + " API pricing and token cost calculator";
  const description = `Compare input and output prices per million tokens for ${count} ${name} models. Estimate monthly costs, check context limits and export your comparison.`;
  return pageMetadata(title,description,"/pricing/"+provider);
}

export default async function ProviderPricing({ params }: Props) {
  const { provider } = await params;
  if (!Object.hasOwn(providers, provider)) notFound();
  return <PricingPage provider={provider} />;
}
