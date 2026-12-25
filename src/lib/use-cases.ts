// Editorial copy and board choice for each guide. Rankings come from picks.ts, never from this file.
export type BoardId =
  | "webdev"
  | "agent-code"
  | "agent-work"
  | "text"
  | "legal"
  | "science"
  | "medicine"
  | "business"
  | "document"
  | "writing";

export type UseCase = {
  slug: string;
  board: BoardId;
  /** Short label for navigation and badges. */
  name: string;
  /** Completes "Best LLM for …". */
  title: string;
  summary: string;
  /** Shown beside the winner where the board is only a stand-in for the job. */
  basis?: string;
  /** What the board measures, and where that differs from the job. */
  measures: string;
  checks: string[];
  /** A dated result from a benchmark we link to but do not rank on. */
  second?: { name: string; url: string; asOf: string; result: string };
};

export const useCases: UseCase[] = [
  {
    slug: "frontend",
    board: "webdev",
    name: "Frontend",
    title: "frontend development",
    summary: "Building pages, components and interactive web apps from a prompt.",
    measures:
      "People compare two working web apps built from the same prompt and choose the better one. It rewards visual quality and working interactions. It does not check accessibility, bundle size or how the code fits an existing design system.",
    checks: [
      "Give it one of your own components and ask for a variant. Matching your conventions is harder than starting from scratch.",
      "Check keyboard navigation, focus states and contrast. Voters rarely do.",
      "If you work from mockups, confirm the model accepts image input.",
    ],
    second: {
      name: "Vibe Code Bench v1.1.1",
      url: "https://www.vals.ai/benchmarks/vibe-code-v1-1-1",
      asOf: "2026-12-22",
      result: "GPT-6.3 Astra leads, then Claude Fable 5.2 and Claude Sonnet 5.6, on building web apps from scratch.",
    },
  },
  {
    slug: "coding-agents",
    board: "agent-code",
    name: "Coding agents",
    title: "coding agents and optimization",
    summary: "Debugging, refactors, migrations and performance work that takes many steps in a real codebase.",
    measures:
      "Arena scores real agent sessions on coding tasks, using signals such as task outcome and tool reliability. No public board isolates performance optimization, so treat this as a shortlist and let your profiler decide.",
    checks: [
      "Compare cost per finished task, not cost per token. A higher effort level can use several times more output.",
      "For optimization work, give the agent a benchmark it can run and a number to beat.",
      "Try a lower effort level first. The table lists each one separately because the cost gap is large.",
    ],
    second: {
      name: "Terminal-Bench 4.1",
      url: "https://www.vals.ai/benchmarks/terminal-bench-4-1",
      asOf: "2026-12-22",
      result: "GPT-6.3 Astra leads, then Claude Opus 5.6 and Claude Fable 5.2, on hard terminal tasks.",
    },
  },
  {
    slug: "daily-driver",
    board: "text",
    name: "Daily driver",
    title: "everyday work",
    summary: "One model for questions, drafts, summaries and quick code through the day.",
    measures:
      "People compare two anonymous answers to their own prompt and pick the one they prefer. It is a broad measure of helpfulness. Preference is not the same as accuracy.",
    checks: [
      "Speed matters more here than anywhere else, and this ranking does not measure it.",
      "The gaps near the top are small. Price and response time can reasonably decide.",
      "These are API prices. A chat subscription can be cheaper for one person.",
    ],
  },
  {
    slug: "business-agents",
    board: "agent-work",
    name: "Business agents",
    title: "business agents",
    summary: "Research, spreadsheets, reports and other multi-step office work handed to an agent.",
    measures:
      "Arena scores real agent sessions on work tasks, using signals such as task outcome and tool reliability. Your own tools and permissions will change the result.",
    checks: [
      "Budget per finished task. The cost column is Arena’s median, so expect some runs to cost far more.",
      "Require approval before the agent sends, pays or deletes anything.",
      "Test with your real documents and connectors, including the messy ones.",
    ],
    second: {
      name: "Vals Index",
      url: "https://www.vals.ai/benchmarks/vals_index",
      asOf: "2026-12-22",
      result: "GPT-6.3 Astra leads, then Claude Fable 5.2 and Claude Opus 5.6, across finance, coding, legal and tax tasks.",
    },
  },
  {
    slug: "legal",
    board: "legal",
    name: "Legal",
    title: "legal work",
    summary: "Contract review, legal research, drafting and policy questions.",
    basis: "Based on which answers people preferred. Voters may not be lawyers, and citations are not checked.",
    measures:
      "People compare answers to legal and government prompts. Voters may not be lawyers, and nobody checks the citations. Use it to build a shortlist, not to establish legal accuracy.",
    checks: [
      "Verify every citation against a primary source. A convincing answer can cite a case that does not exist.",
      "Settle confidentiality first: data retention, training use, region and privilege. This can rule out a provider before quality matters.",
      "If documents cannot leave your infrastructure, start with the open-weight pick.",
    ],
    second: {
      name: "Vals Legal Index",
      url: "https://www.vals.ai/benchmarks/legal_index",
      asOf: "2026-12-22",
      result: "Astra for Law leads, then Gemini 4 Neon and Gemini 4 Carbon, on legal research and drafting graded against rubrics.",
    },
  },
  {
    slug: "biotech",
    board: "science",
    name: "Biotech",
    title: "biotech and life sciences",
    summary: "Literature review, experiment planning, data interpretation and scientific writing.",
    basis: "Based on preferences across life, physical and social science prompts, not biotech alone.",
    measures:
      "People compare answers to life, physical and social science prompts. The category is wider than biotech and does not test lab protocols, sequence analysis or specialist tools.",
    checks: [
      "Ask about a paper you know well, including its limitations. Summaries fail quietly.",
      "Some providers restrict biology topics. Run your real prompts early to find refusals.",
      "For unpublished data, compare retention terms or start with the open-weight pick.",
    ],
    second: {
      name: "Vals Science Index",
      url: "https://www.vals.ai/benchmarks/science_index",
      asOf: "2026-12-21",
      result: "GPT-6.3 Astra leads, then GPT-6.2 Astra and Claude Opus 5.6, on agent tasks that include biology data investigations.",
    },
  },
  {
    slug: "healthcare",
    board: "medicine",
    name: "Healthcare",
    title: "healthcare",
    summary: "Clinical documentation, patient communication and medical questions.",
    basis: "Based on which answers people preferred. Voters may not be clinicians, and clinical safety is not tested.",
    measures:
      "People compare answers to medical and healthcare prompts. Voters may not be clinicians. The ranking says nothing about clinical safety or regulatory approval.",
    checks: [
      "Do not send patient data until the provider has agreed to the terms you need, such as a BAA in the US.",
      "Keep a clinician responsible for anything that reaches a patient or a record.",
      "OpenAI lists separate healthcare versions of several models. Arena does not rate them separately.",
    ],
    second: {
      name: "MedScribe",
      url: "https://www.vals.ai/benchmarks/medscribe",
      asOf: "2026-12-09",
      result: "Claude Opus 5.5 leads, then Claude Fable 5.1 and Claude Sonnet 5.5, on clinical documentation.",
    },
  },
  {
    slug: "finance",
    board: "business",
    name: "Finance",
    title: "finance and business analysis",
    summary: "Company research, financial analysis, planning and management questions.",
    basis: "Based on preferences across business, management and finance prompts. The arithmetic is not checked.",
    measures:
      "People compare answers to business, management and financial prompts. It favours clear explanations and does not verify the arithmetic.",
    checks: [
      "Have the model run calculations in code or a spreadsheet, then check the formula.",
      "Give it the filing or dataset. Do not rely on figures it remembers.",
      "Try a question with a missing input. A useful model says what it cannot know.",
    ],
    second: {
      name: "Vals Finance Index",
      url: "https://www.vals.ai/benchmarks/finance_index",
      asOf: "2026-12-22",
      result: "Gemini 4 Neon leads, then Gemini 4 Carbon and Gemini 4 Hydrogen, on analyst research, modelling and tax tasks.",
    },
  },
  {
    slug: "long-documents",
    board: "document",
    name: "Long documents",
    title: "long documents",
    summary: "Questions, summaries and extraction from PDFs and long reports.",
    measures:
      "People upload a document and compare two answers about it. It does not isolate very long files, where recall often drops before the context limit.",
    checks: [
      "Place a fact you know halfway through your longest file and ask for it.",
      "Input tokens dominate this bill. Raise the input volume in the calculator to match.",
      "Some APIs charge more for long prompts. These estimates use the standard rate.",
    ],
  },
  {
    slug: "writing",
    board: "writing",
    name: "Writing",
    title: "creative writing",
    summary: "Stories, scripts, marketing copy and editing for tone.",
    measures:
      "People compare two pieces of creative writing from the same prompt. Taste varies, so read samples in your own style before choosing.",
    checks: [
      "Paste in three samples of your voice and ask for a fourth.",
      "Check the tenth draft, not only the first. Repeated phrasing appears with volume.",
      "Output tokens dominate this bill. Raise the output volume in the calculator to match.",
    ],
  },
];

export const guidePath = (slug: string) => "/best-for/" + slug;
