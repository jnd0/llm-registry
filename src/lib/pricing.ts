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
};

export const rateKey = (r: Rate) => r.provider + "/" + r.id;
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
  anthropic: {
    name: "Anthropic",
    url: "https://platform.claude.com/docs/en/about-claude/pricing",
    logo: "claude-icon",
  },
  openai: { name: "OpenAI", url: "https://openai.com/api/pricing/", logo: "openai-icon" },
  google: {
    name: "Google",
    url: "https://ai.google.dev/gemini-api/docs/pricing",
    logo: "google-gemini-icon",
  },
  deepseek: {
    name: "DeepSeek",
    url: "https://api-docs.deepseek.com/quick_start/pricing",
    logo: "deepseek-icon",
  },
  groq: { name: "Groq", url: "https://groq.com/pricing", logo: "groq" },
  mistral: { name: "Mistral", url: "https://mistral.ai/pricing", logo: "mistral-ai-icon" },
  xai: { name: "xAI", url: "https://docs.x.ai/docs/models", logo: "grok-icon" },
};
