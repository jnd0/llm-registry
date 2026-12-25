export type Rate = {
  id: string;
  provider: string;
  name: string;
  input: number;
  output: number;
  context: number;
  open: boolean;
  vision: boolean;
  tools: boolean;
  released: string | null;
  canonical: string | null;
  maxOutput: number | null;
  reasoning: boolean | null;
  beta: boolean;
};

export const rateKey = (r: Rate) => r.provider + "/" + r.id;
// A shared name alone is not enough to link two deployments.
export const modelKey = (r: Rate) => (r.canonical ? "model:" + r.canonical : "api:" + rateKey(r));
export function sameModel(a: Rate, b: Rate) {
  return !!a.canonical && a.canonical === b.canonical;
}

export function newestReleases<T extends Rate>(rates: T[], asOf: string) {
  const seen = new Set<string>();
  return rates
    .filter((r) => r.released && r.released <= asOf)
    .sort((a, b) => b.released!.localeCompare(a.released!) || a.name.length - b.name.length)
    .filter((r) => {
      const key = modelKey(r);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

// Accept display names, provider-qualified IDs and common spacing variations.
export function matchesPrice(query: string, ...fields: string[]) {
  const simplify = (text: string) => text.toLowerCase().replace(/[\s_/-]+/g, "");
  const term = simplify(query);
  return fields.some((field) => simplify(field).includes(term));
}

export function monthlyCost(rate: Rate, inputMillions: number, outputMillions: number) {
  const input = rate.input * inputMillions,
    output = rate.output * outputMillions;
  return { input, output, total: input + output };
}
export function creditLink(provider: string, placement: string) {
  const pages: Record<string, string> = {
    openai: "openai-startup-credits",
    google: "google-for-startups-cloud",
    "google deepmind": "google-for-startups-cloud",
    microsoft: "microsoft-founders-hub",
    amazon: "aws-activate",
    "amazon web services": "aws-activate",
  };
  const slug = pages[provider.toLowerCase()];
  return slug
    ? "https://startup-perks.com/perks/" +
        slug +
        "/?utm_source=llm-registry&utm_medium=referral&utm_campaign=" +
        placement
    : null;
}
export const providers: Record<string, { name: string; url: string; logo: string }> = {
  alibaba: {
    name: "Alibaba Cloud",
    url: "https://www.alibabacloud.com/help/en/model-studio/model-pricing",
    logo: "qwen-icon",
  },
  cerebras: { name: "Cerebras", url: "https://www.cerebras.ai/pricing", logo: "cerebras-icon" },
  cohere: { name: "Cohere", url: "https://cohere.com/pricing", logo: "cohere-icon" },
  deepinfra: { name: "DeepInfra", url: "https://deepinfra.com/pricing", logo: "deepinfra-icon" },
  meta: { name: "Meta", url: "https://dev.meta.ai/products/meta-model-api", logo: "meta-icon" },
  minimax: {
    name: "MiniMax",
    url: "https://platform.minimax.io/docs/pricing/overview",
    logo: "minimax-icon",
  },
  moonshotai: { name: "Moonshot AI", url: "https://platform.kimi.ai/docs/pricing/chat", logo: "kimi-icon-clean" },
  togetherai: { name: "Together AI", url: "https://www.together.ai/pricing", logo: "togetherai-icon" },
  zai: { name: "Z.AI", url: "https://docs.z.ai/guides/overview/pricing", logo: "z-ai" },
  anthropic: {
    name: "Anthropic",
    url: "https://platform.claude.com/docs/en/about-claude/pricing",
    logo: "claude-icon",
  },
  openai: { name: "OpenAI", url: "https://developers.openai.com/api/docs/pricing", logo: "openai-icon" },
  google: {
    name: "Google",
    url: "https://aistudio.google.com/docs/pricing",
    logo: "google-gemini-icon",
  },
  deepseek: {
    name: "DeepSeek",
    url: "https://api-docs.deepseek.com/quick_start/pricing",
    logo: "deepseek-icon",
  },
  groq: { name: "Groq", url: "https://console.groq.com/docs/models", logo: "groq" },
  mistral: { name: "Mistral", url: "https://mistral.ai/pricing", logo: "mistral-ai-icon" },
  xai: { name: "xAI", url: "https://docs.grok.com/developers/models", logo: "grok-icon" },
};

// DeepSeek publishes two time bands. Only label rates checked against its pricing table.
export function isOffPeak(r: Rate) {
  return (
    r.provider === "deepseek" &&
    ((r.id === "deepseek-v4-pro" && r.input === 0.66 && r.output === 1.98) ||
      (r.id === "deepseek-flash" && r.input === 0.15 && r.output === 0.6))
  );
}
export function providerLabel(r: Rate) {
  return providers[r.provider].name + (isOffPeak(r) ? " · Off-peak" : "");
}
export const offPeakNote = "DeepSeek estimates use off-peak rates. Peak rates are double.";

export const maxModels = 6;
export const validVolume = (value: string) =>
  /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) &&
  Number.isFinite(+value) &&
  +value >= 0 &&
  +value <= 1_000_000;

export function estimateFromRequests(requests: string, prompt: string, response: string) {
  if (![requests, prompt, response].every((n) => n.trim() && Number.isSafeInteger(+n) && +n >= 0))
    return null;
  const input = String((+requests * +prompt) / 1e6);
  const output = String((+requests * +response) / 1e6);
  return validVolume(input) && validVolume(output) ? { input, output } : null;
}

export function comparisonParams(input: string, output: string, selected: string[]) {
  const params = new URLSearchParams({ input, output });
  for (const key of selected) params.append("model", key);
  return params;
}

export function readComparison(params: URLSearchParams, rates: Rate[]) {
  const input = params.get("input") ?? "";
  const output = params.get("output") ?? "";
  if (!validVolume(input) || !validVolume(output)) return null;
  const keys = new Set(rates.map(rateKey));
  const requested = [...new Set(params.getAll("model"))];
  const selected = requested.filter((key) => keys.has(key)).slice(0, maxModels);
  return { input, output, selected, missing: requested.length !== selected.length };
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (n: number) => (n > 0 && n < 0.01 ? "<$0.01" : usd.format(n));
export type CostRow = Rate & { key: string; cost: ReturnType<typeof monthlyCost> };

export function pricingCsv(rows: CostRow[], input: string, output: string, checked: string) {
  // Model identifiers and names come from the upstream snapshot.
  function quote(value: string | number) {
    const text = String(value).replace(/^[\s]*[=+@-]/, "'$&");
    return '"' + text.replaceAll('"', '""') + '"';
  }
  return [
    [
      "Provider",
      "Model ID",
      "Model",
      "Context",
      "Input USD / 1M",
      "Output USD / 1M",
      "Monthly input (M)",
      "Monthly output (M)",
      "Monthly USD",
      "Rates checked",
      "Provider URL",
      "Rate notes",
      "Release date",
      "Canonical model ID",
    ],
    ...rows.map((r) => [
      providers[r.provider].name,
      r.id,
      r.name,
      r.context,
      r.input,
      r.output,
      +input,
      +output,
      +r.cost.total.toPrecision(14),
      checked,
      providers[r.provider].url,
      isOffPeak(r) ? offPeakNote : "",
      r.released ?? "",
      r.canonical ?? "",
    ]),
  ]
    .map((line) => line.map(quote).join(","))
    .join("\r\n");
}

// Only bridge the two snapshots when the deployment, display name and catalog ID agree.
export function matchesBenchmark(rate: Rate, model: { id: string; name: string; provider: string }) {
  return (
    (providers[rate.provider].name === model.provider || (rate.provider === "google" && model.provider === "Google DeepMind")) &&
    rate.name === model.name &&
    rate.id.replaceAll(".", "-") === model.id
  );
}

export function modelPath(rate: Rate) {
  return "/models/" + rateKey(rate).split("/").map(encodeURIComponent).join("/");
}

export const formatRate = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 6,
}).format;
export const formatTokens = new Intl.NumberFormat("en-US").format;
// Node and WebKit disagree on "Sept" vs "Sep" for en-GB during hydration.
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function displayDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return [day, months[month - 1], year].join(" ");
}
