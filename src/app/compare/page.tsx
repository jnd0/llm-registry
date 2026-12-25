import { ModelComparison } from "@/components/model-comparison";
import { logos } from "@/lib/provider-logos";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "Compare LLM API prices and model features",
  "Compare up to six APIs side by side using your own monthly token volume. See input and output costs, context limits, tool calling and vision support.",
  "/compare",
);

export default function ComparePage() {
  return <ModelComparison logos={logos} />;
}
