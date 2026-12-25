import type { Model } from "@/types";

/**
 * Scores copied from published model cards and system cards.
 * Prefer the newest figure from the model's own maker. Otherwise use another card and say whose in the note.
 * Where a card says its runs are not comparable with an evaluator's, record one of the two sets only.
 * Give each model one figure per benchmark. Keep versions and test settings in separate benchmarks.
 */
type Report = {
  benchmark: string;
  source: string;
  date: string;
  /** Set only for an independent evaluator's run or the benchmark's official leaderboard. */
  independent?: true;
  notes: string;
  scores: Record<string, number>;
};

const opus56 = { source: "anthropic-opus-56-card", date: "2026-12-21" };
const fable52 = { source: "anthropic-fable-52-card", date: "2026-11-09" };
const sonnet55 = { source: "anthropic-sonnet-55-card", date: "2026-09-28" };
const opus55 = { source: "anthropic-opus-55-card", date: "2026-09-22" };
const fable51 = { source: "anthropic-fable-51-card", date: "2026-09-01" };
const opus5 = { source: "anthropic-opus-5-card", date: "2026-07-24" };
const gpt63 = { source: "openai-gpt63-announce", date: "2026-12-11" };
const gpt63Safety = { source: "openai-gpt63-safety", date: "2026-12-11" };
const helium = { source: "gemini-helium-card", date: "2026-12-18" };
const neon = { source: "gemini-4-neon-card", date: "2026-11-18" };
const hydrogen = { source: "gemini-4-hydrogen-card", date: "2026-11-12" };
const carbon = { source: "gemini-4-carbon-card", date: "2026-11-10" };
const flash38 = { source: "gemini-38-card", date: "2026-09-02" };
const mimo = { source: "mimo-v26-card", date: "2026-09-22" };
const deepseek1214 = { source: "deepseek-v41-1214-card", date: "2026-12-14" };
const deepseek41 = { source: "deepseek-v41-card", date: "2026-09-10" };
const kimi31 = { source: "kimi-k3-1-pro-card", date: "2026-12-17" };

const anthropicMax = "Anthropic evaluation at the highest effort.";
const inAnthropic = "As reported by the developer or benchmark operator in Anthropic's card.";
const byGoogle = "Run by Google, a competitor.";

export const reports: Report[] = [
  // Terminal-Bench. Each version is a different test.
  {
    ...opus56, benchmark: "terminal-bench-4-1", notes: anthropicMax,
    scores: { "claude-opus-5-6": 73, "claude-sonnet-5-6": 67.9, "claude-opus-5-5": 69.2, "claude-sonnet-5-5": 68.8, "claude-fable-5-2": 68 },
  },
  { ...opus56, benchmark: "terminal-bench-4-1", notes: inAnthropic, scores: { "gpt-6-2-sol": 61.5 } },
  { ...gpt63, benchmark: "terminal-bench-4-1", notes: "OpenAI evaluation.", scores: { "gpt-6-3-astra": 67.3 } },
  { ...neon, benchmark: "terminal-bench-4-1", independent: true, notes: "Run by Artificial Analysis with Antigravity CLI. Adjusted for cheating.", scores: { "gemini-4-neon": 65.2 } },
  { ...helium, benchmark: "terminal-bench-4-1", notes: "Google DeepMind evaluation. Adjusted for cheating.", scores: { "gemini-helium": 60, "gemini-4-hydrogen": 59.7 } },
  { ...helium, benchmark: "terminal-bench-4-1", independent: true, notes: "Official leaderboard result, listed in Google's model card.", scores: { "gpt-6-1-terra": 53.3 } },
  { ...deepseek1214, benchmark: "terminal-bench-4-1", notes: "Claude Code harness.", scores: { "deepseek-v4-1-flash-1214": 61.1 } },
  {
    ...deepseek1214, benchmark: "terminal-bench-4-1", notes: "Listed in DeepSeek's model card. Not the developer's own card.",
    scores: { "kimi-k3-1-pro": 68.2, "minimax-m4": 56.6 },
  },
  { ...opus55, benchmark: "terminal-bench-4", notes: "Anthropic evaluation. Extra high effort for Opus 5.5.", scores: { "claude-opus-5-5": 66.4, "claude-opus-5": 52.3, "claude-fable-5-1": 55.8 } },
  { ...opus55, benchmark: "terminal-bench-4", notes: inAnthropic, scores: { "gpt-6-astra": 57.9 } },
  { ...fable51, benchmark: "terminal-bench-4", notes: "Anthropic evaluation.", scores: { "claude-fable-5": 42 } },
  { ...kimi31, benchmark: "terminal-bench-4", notes: "Claude Code harness, max effort.", scores: { "kimi-k3-1-pro": 65.7 } },
  { ...carbon, benchmark: "terminal-bench-4", independent: true, notes: "Run by Artificial Analysis.", scores: { "gemini-4-carbon": 65.2 } },
  {
    ...flash38, benchmark: "terminal-bench-4", independent: true, notes: "Official leaderboard result, listed in Google's model card.",
    scores: { "gemini-3-8-flash": 19.1, "gemini-3-7-flash": 11.2, "claude-sonnet-5": 12.4, "gpt-5-6-sol": 37.3, "gpt-5-6-terra": 23.6 },
  },
  { ...mimo, benchmark: "terminal-bench-4", notes: "Xiaomi evaluation of the launch release.", scores: { "mimo-v2-6-pro": 34.9, "mimo-v2-6-flash": 28.8 } },
  { ...flash38, benchmark: "terminal-bench-2-1", notes: "Google DeepMind evaluation.", scores: { "gemini-3-8-flash": 89.4, "gemini-3-7-flash": 85.8 } },
  {
    ...flash38, benchmark: "terminal-bench-2-1", independent: true, notes: "From the official leaderboard or Artificial Analysis, listed in Google's model card.",
    scores: { "claude-opus-5": 89.1, "claude-sonnet-5": 80.4, "gpt-5-6-sol": 88.8, "gpt-5-6-terra": 87.4 },
  },
  { ...mimo, benchmark: "terminal-bench-2-1", notes: "Xiaomi evaluation of the launch release.", scores: { "mimo-v2-6-pro": 89.9, "mimo-v2-6-flash": 87.6 } },
  { ...mimo, benchmark: "terminal-bench-2-1", notes: "Listed in Xiaomi's model card. Not the developer's own card.", scores: { "claude-fable-5": 84.3 } },
  { ...deepseek41, benchmark: "terminal-bench-2-1", notes: "Listed in DeepSeek's model card. Not the developer's own card.", scores: { "kimi-k3": 88.3 } },
  {
    ...opus56, benchmark: "terminal-bench-science", notes: anthropicMax,
    scores: { "claude-opus-5-6": 79.3, "claude-sonnet-5-6": 74.9, "claude-opus-5-5": 58.7, "claude-sonnet-5-5": 59.9, "claude-fable-5-2": 74.6 },
  },
  { ...opus56, benchmark: "terminal-bench-science", notes: inAnthropic, scores: { "gpt-6-2-sol": 68 } },
  { ...fable51, benchmark: "terminal-bench-science", notes: "Anthropic evaluation.", scores: { "claude-fable-5-1": 52.6, "claude-fable-5": 24.7, "claude-opus-5": 29 } },
  { ...fable51, benchmark: "terminal-bench-science", notes: inAnthropic, scores: { "gpt-5-6-sol": 22.4 } },
  { ...opus55, benchmark: "terminal-bench-science", notes: inAnthropic, scores: { "gpt-6-astra": 64.6 } },
  { ...gpt63, benchmark: "terminal-bench-science", notes: "OpenAI evaluation.", scores: { "gpt-6-3-astra": 78.9 } },
  { ...neon, benchmark: "terminal-bench-science", notes: "Google DeepMind evaluation.", scores: { "gemini-4-neon": 70.5 } },
  { ...helium, benchmark: "terminal-bench-science", notes: "Google DeepMind evaluation with Antigravity CLI.", scores: { "gemini-helium": 61, "gemini-4-hydrogen": 52.9 } },
  { ...helium, benchmark: "terminal-bench-science", notes: "OpenAI evaluation, listed in Google's model card.", scores: { "gpt-6-1-terra": 58.3 } },
  { ...carbon, benchmark: "terminal-bench-science", independent: true, notes: "Run by Artificial Analysis.", scores: { "gemini-4-carbon": 64.8 } },
  { ...deepseek1214, benchmark: "terminal-bench-science", notes: "Claude Code harness.", scores: { "deepseek-v4-1-flash-1214": 46.5 } },
  { ...deepseek1214, benchmark: "terminal-bench-science", notes: "Listed in DeepSeek's model card. Not the developer's own card.", scores: { "minimax-m4": 42.9 } },
  { ...kimi31, benchmark: "terminal-bench-science", notes: "Claude Code harness, max effort.", scores: { "kimi-k3-1-pro": 38.1 } },

  // Coding.
  {
    ...opus56, benchmark: "frontiercode-2", independent: true, notes: "Run by Cognition, listed in Anthropic's card. Best effort level for each model.",
    scores: { "claude-opus-5-6": 57.6, "claude-sonnet-5-6": 52.1, "claude-opus-5-5": 47.3, "claude-sonnet-5-5": 42.2, "claude-fable-5-2": 50.2 },
  },
  {
    ...opus56, benchmark: "frontiercode-2", independent: true, notes: "Run by Cognition, listed in Anthropic's card. Best effort level for each model.",
    scores: { "gpt-6-3-astra": 44.1, "gpt-6-2-sol": 43.8, "gemini-helium": 37 },
  },
  { ...neon, benchmark: "frontiercode-2", independent: true, notes: "Run by Cognition at high effort, listed in Google's model card.", scores: { "gemini-4-neon": 46.2 } },
  { ...fable52, benchmark: "deepswe", notes: "Anthropic evaluation, five trials.", scores: { "claude-fable-5-2": 74.3 } },
  { ...opus55, benchmark: "deepswe", notes: "Anthropic evaluation, five trials.", scores: { "claude-opus-5-5": 74.2 } },
  { ...sonnet55, benchmark: "deepswe", notes: "Anthropic evaluation, five trials.", scores: { "claude-sonnet-5-5": 71 } },
  { ...fable51, benchmark: "deepswe", notes: "Anthropic evaluation, five trials.", scores: { "claude-fable-5-1": 67.4 } },
  { ...opus5, benchmark: "deepswe", notes: "Anthropic evaluation.", scores: { "claude-opus-5": 68.8, "claude-fable-5": 69.7 } },
  { ...opus5, benchmark: "deepswe", notes: inAnthropic, scores: { "gpt-5-6-sol": 72.7 } },
  { ...flash38, benchmark: "deepswe", notes: "Google DeepMind evaluation, high effort.", scores: { "gemini-3-8-flash": 73.7 } },
  {
    ...flash38, benchmark: "deepswe", independent: true, notes: "Official leaderboard result, listed in Google's model card.",
    scores: { "gemini-3-7-flash": 65.3, "claude-sonnet-5": 53.8, "gpt-5-6-terra": 69.6 },
  },
  { ...kimi31, benchmark: "deepswe", notes: "Claude Code harness, max effort.", scores: { "kimi-k3-1-pro": 75.5 } },
  { ...mimo, benchmark: "deepswe", notes: "Xiaomi evaluation of the launch release.", scores: { "mimo-v2-6-pro": 71.9, "mimo-v2-6-flash": 67.9 } },
  { ...deepseek41, benchmark: "deepswe", notes: "Listed in DeepSeek's model card. Not the developer's own card.", scores: { "kimi-k3": 67.5 } },
  { ...opus5, benchmark: "swe-bench-verified", notes: "Anthropic evaluation, five trials.", scores: { "claude-opus-5": 96 } },
  { ...fable52, benchmark: "swe-bench-pro", notes: "Anthropic evaluation, five trials.", scores: { "claude-fable-5-2": 93, "claude-opus-5-5": 89.9, "claude-fable-5-1": 81.2 } },
  { ...opus55, benchmark: "swe-bench-pro", notes: "Anthropic evaluation, five trials.", scores: { "claude-opus-5": 79.2 } },
  { ...sonnet55, benchmark: "swe-bench-pro", notes: "Anthropic evaluation, five trials.", scores: { "claude-sonnet-5-5": 81.3, "claude-sonnet-5": 63.2 } },
  { ...opus5, benchmark: "swe-bench-pro", notes: inAnthropic, scores: { "gpt-5-6-sol": 64.6 } },
  { ...fable52, benchmark: "swe-multilingual", notes: "Anthropic evaluation, five trials.", scores: { "claude-fable-5-2": 96.6, "claude-opus-5-5": 93.9, "claude-fable-5-1": 89.1 } },
  { ...opus55, benchmark: "swe-multilingual", notes: "Anthropic evaluation, five trials.", scores: { "claude-opus-5": 89.5 } },
  { ...sonnet55, benchmark: "swe-multilingual", notes: "Anthropic evaluation, five trials.", scores: { "claude-sonnet-5-5": 90.3, "claude-sonnet-5": 78.3 } },
  { ...opus5, benchmark: "swe-multilingual", notes: "Anthropic evaluation, five trials.", scores: { "claude-fable-5": 86.6 } },
  { ...fable52, benchmark: "swe-multimodal", notes: "Anthropic evaluation, five trials.", scores: { "claude-fable-5-2": 74.1, "claude-opus-5-5": 61.4, "claude-fable-5-1": 54.7 } },
  { ...opus55, benchmark: "swe-multimodal", notes: "Anthropic evaluation, five trials.", scores: { "claude-opus-5": 59.4 } },
  { ...sonnet55, benchmark: "swe-multimodal", notes: "Anthropic evaluation, five trials.", scores: { "claude-sonnet-5-5": 54.3, "claude-sonnet-5": 28.1 } },
  { ...opus5, benchmark: "swe-multimodal", notes: "Anthropic evaluation, five trials.", scores: { "claude-fable-5": 54.1, "claude-opus-4-8": 38.4 } },
  { ...mimo, benchmark: "cybergym", notes: "Xiaomi evaluation of the launch release.", scores: { "mimo-v2-6-pro": 94, "mimo-v2-6-flash": 95.1 } },

  // Computer use and office work.
  {
    ...opus56, benchmark: "osworld-2-1", notes: "Anthropic evaluation at the highest effort. Average of five runs, partial credit.",
    scores: { "claude-opus-5-6": 89.9, "claude-sonnet-5-6": 89.1, "claude-opus-5-5": 87.2, "claude-sonnet-5-5": 84, "claude-fable-5-2": 89.6 },
  },
  {
    ...opus56, benchmark: "osworld-2-1", notes: "Run by Anthropic, a competitor. Average of five runs, partial credit.",
    scores: { "gpt-6-3-astra": 87.4, "gpt-6-2-sol": 78, "gemini-4-neon": 87.8 },
  },
  { ...fable52, benchmark: "osworld-2-1", notes: "Anthropic evaluation before minor grading fixes. Partial credit.", scores: { "claude-fable-5-1": 83.5 } },
  { ...fable52, benchmark: "osworld-2-1", notes: "Run by Anthropic, a competitor, before minor grading fixes. Partial credit.", scores: { "gpt-6-astra": 79.5 } },
  // Google reports its own models' best of three runs here, so those scores are left out.
  { ...hydrogen, benchmark: "osworld-2-1", notes: "OpenAI evaluation, listed in Google's model card. Number of runs not stated.", scores: { "gpt-6-1-terra": 74.2 } },
  { ...deepseek1214, benchmark: "osworld-2-1", notes: "DeepSeek evaluation. Number of runs not stated.", scores: { "deepseek-v4-1-flash-1214": 83.3 } },
  { ...mimo, benchmark: "osworld-verified", notes: "Xiaomi evaluation of the launch release.", scores: { "mimo-v2-6-pro": 82, "mimo-v2-6-flash": 80.8 } },
  { ...mimo, benchmark: "osworld-verified", notes: "Listed in Xiaomi's model card. Not the developer's own card.", scores: { "claude-opus-5": 83.4, "gpt-5-6-sol": 83 } },
  {
    ...opus56, benchmark: "automationbench-1-5", independent: true, notes: "Run by Zapier.",
    scores: {
      "claude-opus-5-6": 63, "claude-sonnet-5-6": 50, "claude-opus-5-5": 27, "claude-sonnet-5-5": 35, "claude-fable-5-2": 45,
      "gpt-6-3-astra": 45, "gemini-4-neon": 71, "gemini-helium": 52,
    },
  },
  { ...helium, benchmark: "automationbench-1-5", independent: true, notes: "Run by Zapier, listed in Google's model card.", scores: { "gemini-4-hydrogen": 44, "gpt-6-1-terra": 24 } },
  {
    ...opus56, benchmark: "harvey-lab-2", independent: true, notes: "Harvey rating as of December 18, 2026, listed in Anthropic's card.",
    scores: {
      "claude-opus-5-6": 2219, "claude-sonnet-5-6": 2109, "claude-opus-5-5": 2031, "claude-sonnet-5-5": 2029, "claude-fable-5-2": 2132,
      "gpt-6-3-astra": 1996, "gemini-4-neon": 1719,
    },
  },

  // Knowledge, health and science.
  {
    ...opus56, benchmark: "healthbench-professional", independent: true, notes: "Run by Artificial Analysis. Raw score, before the length adjustment.",
    scores: {
      "claude-opus-5-6": 76.7, "claude-sonnet-5-6": 76.1, "claude-opus-5-5": 71.4, "claude-sonnet-5-5": 70.8, "claude-fable-5-2": 71.1,
      "gpt-6-3-astra": 72, "gpt-6-2-sol": 65.3, "gemini-4-neon": 75.1,
    },
  },
  // Artificial Analysis runs only. Anthropic says its own runs are not directly comparable with these.
  {
    ...opus56, benchmark: "hle-diamond", independent: true, notes: "Run by Artificial Analysis, listed in Anthropic's card.",
    scores: { "gpt-6-3-astra": 73.9, "gpt-6-2-sol": 64, "gemini-4-neon": 71.3, "gemini-helium": 64.7 },
  },
  { ...neon, benchmark: "hle-diamond", independent: true, notes: "Run by Artificial Analysis, listed in Google's model card.", scores: { "claude-opus-5-5": 67.9 } },
  {
    ...helium, benchmark: "hle-diamond", independent: true, notes: "Run by Artificial Analysis, listed in Google's model card.",
    scores: { "gemini-4-hydrogen": 58.8, "claude-sonnet-5-5": 53.3, "gpt-6-1-terra": 47.3 },
  },
  {
    ...gpt63Safety, benchmark: "gpqa-diamond", notes: "OpenAI evaluation without tools. Best result across effort levels, without production safeguards.",
    scores: { "gpt-6-3-astra": 96.6, "gpt-6-2-astra": 97, "gpt-6-2-sol": 96, "gpt-6-1-terra": 93.6 },
  },
  { ...flash38, benchmark: "hle-verified", notes: "Google DeepMind evaluation.", scores: { "gemini-3-8-flash": 54.9 } },
  { ...flash38, benchmark: "hle-verified", notes: byGoogle, scores: { "claude-opus-5": 54.4, "gpt-5-6-sol": 54.5 } },
  { ...flash38, benchmark: "charxiv-reasoning", notes: "Google DeepMind evaluation. No tools.", scores: { "gemini-3-8-flash": 86.2 } },
  { ...flash38, benchmark: "charxiv-reasoning", notes: byGoogle + " No tools.", scores: { "claude-opus-5": 83.7, "gpt-5-6-sol": 85.8 } },
  { ...flash38, benchmark: "lvbench", notes: "Google DeepMind evaluation. Static setup. The agentic setup scored 87.8.", scores: { "gemini-3-8-flash": 87.1 } },
  { ...flash38, benchmark: "lvbench", notes: byGoogle + " Fewer frames for Claude than for GPT.", scores: { "claude-opus-5": 75.4, "gpt-5-6-sol": 82.1 } },
  { ...neon, benchmark: "lvbench", notes: "Google DeepMind evaluation.", scores: { "gemini-4-neon": 89 } },
  { ...neon, benchmark: "lvbench", notes: byGoogle + " Frame counts differ by model.", scores: { "claude-opus-5-5": 83.7, "gpt-6-2-sol": 87.6 } },
];

export const cardScores: Record<string, Model["scores"]> = {};
for (const { benchmark, source, date, independent, notes, scores } of reports) {
  for (const [id, score] of Object.entries(scores)) {
    (cardScores[id] ??= {})[benchmark] = {
      score,
      sourceId: source,
      asOfDate: date,
      verified: independent ?? false,
      verificationLevel: independent ? "third_party" : "provider",
      notes,
    };
  }
}

// Dates, context and prices are from the models.dev snapshot of 2026-12-25.
const model = (
  id: string, name: string, provider: string, releaseDate: string, contextWindow: number, input: number, output: number, isOpenSource = false,
): Model => ({
  id, name, provider, releaseDate, isOpenSource,
  capabilities: ["text", "vision", "reasoning"],
  specs: { contextWindow, parameters: "Unknown", pricing: { input, output } },
  metadataSourceId: "models-dev",
  metadataAsOfDate: "2026-12-25",
  scores: {},
});

export const cardModels: Model[] = [
  model("claude-sonnet-5-6", "Claude Sonnet 5.6", "Anthropic", "2026-12-21", 1000000, 2, 10),
  model("claude-fable-5-2", "Claude Fable 5.2", "Anthropic", "2026-11-09", 1000000, 8, 40),
  model("claude-sonnet-5-5", "Claude Sonnet 5.5", "Anthropic", "2026-09-28", 1000000, 2, 10),
  model("claude-opus-5-5", "Claude Opus 5.5", "Anthropic", "2026-09-22", 1000000, 4, 20),
  model("claude-fable-5-1", "Claude Fable 5.1", "Anthropic", "2026-09-01", 1000000, 10, 50),
  model("gemini-helium", "Gemini Helium", "Google DeepMind", "2026-12-18", 1048576, 1.5, 7.5),
  model("gemini-4-neon", "Gemini 4 Neon", "Google DeepMind", "2026-11-18", 1048576, 3, 15),
  model("gemini-4-hydrogen", "Gemini 4 Hydrogen", "Google DeepMind", "2026-11-12", 1048576, 1.5, 7.5),
  model("gpt-6-2-astra", "GPT-6.2 Astra", "OpenAI", "2026-11-17", 1050000, 8, 40),
  model("gpt-6-2-sol", "GPT-6.2 Sol", "OpenAI", "2026-11-17", 1050000, 2, 10),
  model("gpt-6-1-terra", "GPT-6.1 Terra", "OpenAI", "2026-10-26", 1050000, 1, 5),
  model("deepseek-v4-1-flash-1214", "DeepSeek V4.1 Flash 1214", "DeepSeek", "2026-12-14", 1048576, 0.098, 0.294, true),
  model("mimo-v2-6-pro", "MiMo V2.6 Pro", "Xiaomi", "2026-09-22", 1048576, 0.387, 0.783, true),
  model("mimo-v2-6-flash", "MiMo V2.6 Flash", "Xiaomi", "2026-09-22", 1048576, 0.14, 0.28, true),
  model("minimax-m4", "MiniMax M4", "Minimax", "2026-12-03", 1000000, 0.8, 3.1),
  model("muse-wonder", "Muse Wonder", "Meta", "2026-10-12", 1048576, 4, 20),
  model("qwen-3-8-max", "Qwen3.8 Max", "Alibaba", "2026-08-03", 1000000, 2, 6),
];
