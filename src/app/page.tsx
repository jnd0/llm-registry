import { pageMetadata } from "@/lib/site";
import { PricingPage } from "@/components/pricing-page";

const title = "LLM API pricing and cost calculator";
const description =
  "Compare input and output prices, estimate your monthly token bill and check model features and limits.";
export const metadata = pageMetadata(title, description, "/");

export default function Home() {
  return <PricingPage />;
}
