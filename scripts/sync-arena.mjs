// Arena publishes this dataset under CC BY 4.0. Its website is not scraped.
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { useCases } from "../src/lib/use-cases.ts";
import { choosePicks, rankModels, splitEffort, valuePool } from "../src/lib/picks.ts";
import { isOffPeak, monthlyCost, rateKey } from "../src/lib/pricing.ts";

const file = "src/data/arena.json";
const dataset = "lmarena-ai/leaderboard-dataset";
const page = "https://arena.ai/leaderboard/";
const boards = {
  webdev: ["webdev", "overall", "code/webdev"],
  "agent-code": ["agent_capability", "code", "agent/code"],
  "agent-work": ["agent_capability", "work", "agent/work"],
  text: ["text", "overall", "chat/text"],
  legal: ["text", "industry_legal_and_government", "chat/text"],
  science: ["text", "industry_life_and_physical_and_social_science", "chat/text"],
  medicine: ["text", "industry_medicine_and_healthcare", "chat/text"],
  business: ["text", "industry_business_and_management_and_financial_operations", "chat/text"],
  document: ["document", "overall", "chat/document"],
  writing: ["text", "creative_writing", "chat/text"],
};
// The same view as each arena.ai page: text and vision apply style control by default.
const benchmarkBoards = {
  "lmarena-elo": ["text_style_control", "overall"],
  "lmarena-webdev-elo": ["webdev", "overall"],
  "lmarena-vision-elo": ["vision_style_control", "overall"],
  "lmarena-document-elo": ["document", "overall"],
  "lmarena-search-elo": ["search", "overall"],
};
const row = z.object({
  model: z.string().min(1),
  rating: z.number().finite(),
  lower: z.number().finite(),
  upper: z.number().finite(),
  votes: z.number().int().positive(),
  published: z.iso.date(),
});

async function fetchRows(config, category, order, attempts = 4) {
  const query = new URLSearchParams({
    dataset,
    config,
    split: "latest",
    where: `"category"='${category}'`,
    orderby: `"${order}" DESC`,
    length: "100",
  });
  let rows;
  try {
    const response = await fetch("https://datasets-server.huggingface.co/filter?" + query, {
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw Error("status " + response.status);
    ({ rows } = await response.json());
  } catch (cause) {
    // The dataset server stalls now and then.
    if (attempts > 1) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return fetchRows(config, category, order, attempts - 1);
    }
    throw Error(`Arena import failed for ${config}/${category}: ${cause.message}`, { cause });
  }
  if (rows.length < 20) throw Error(`Check Arena coverage for ${config}/${category}`);
  return rows.map((entry) => entry.row);
}

const round = (n, digits = 1) => Number(n.toFixed(digits));
async function importSnapshot() {
  const fetched = Object.fromEntries(
    await Promise.all(
      [["costs", ["agent", "overall"]], ...Object.entries(boards), ...Object.entries(benchmarkBoards)].map(async ([id, [config, category]]) => [
        id,
        await fetchRows(config, category, { agent: "score", agent_capability: "index_score" }[config] ?? "rating"),
      ]),
    ),
  );

  const costs = new Map(
    fetched.costs
      .filter((r) => r.cost_per_task_p50 > 0)
      .map((r) => [r.model_name, round(r.cost_per_task_p50, 6)]),
  );

  const next = {
    source: "https://huggingface.co/datasets/" + dataset,
    license: "https://creativecommons.org/licenses/by/4.0/",
    checked: new Date().toISOString().slice(0, 10),
    boards: {},
    benchmarks: {},
  };
  for (const [id, [config, , path]] of Object.entries(boards)) {
    const agent = config === "agent_capability";
    const prefix = agent ? "index_score" : "rating";
    const rows = fetched[id].map((r) =>
      row.parse({
        model: r.model_name,
        rating: round(r[prefix]),
        lower: round(agent ? r.index_score_ci_lower : r.rating_lower),
        upper: round(agent ? r.index_score_ci_upper : r.rating_upper),
        votes: agent ? r.session_count : r.vote_count,
        published: r.leaderboard_publish_date,
      }),
    );
    const published = rows[0].published;
    if (rows.some((r) => r.published !== published)) throw Error("Mixed snapshot dates for " + id);
    next.boards[id] = {
      url: page + path,
      published,
      agent,
      rows: rows.flatMap(({ published: _, ...r }) => {
        if (!agent) return [r];
        // Without a cost, an agent run cannot be compared on value.
        const taskCost = costs.get(r.model);
        return taskCost ? [{ ...r, taskCost }] : [];
      }),
    };
  }
  for (const id of Object.keys(benchmarkBoards)) {
    const published = fetched[id][0].leaderboard_publish_date;
    if (fetched[id].some((r) => r.leaderboard_publish_date !== published)) throw Error("Mixed snapshot dates for " + id);
    if (new Set(fetched[id].map((r) => r.model_name)).size < fetched[id].length) throw Error("Repeated model names for " + id);
    next.benchmarks[id] = {
      published,
      ratings: Object.fromEntries(
        fetched[id].map((r) => [z.string().min(1).parse(r.model_name), round(z.number().finite().parse(r.rating), 0)]),
      ),
    };
  }
  return next;
}

// Ratings move daily. Ask for review only when a pick changes or the snapshot is a week old.
const priceMap = ({ rates }) => new Map(rates.filter((r) => !isOffPeak(r)).map((r) => [rateKey(r), r]));
const links = JSON.parse(readFileSync("src/data/arena-models.json", "utf8"));
const prices = priceMap(JSON.parse(readFileSync("src/data/prices.json", "utf8")));
// The price sync has already replaced prices.json, so compare with what is committed.
function committed(path) {
  if (!execFileSync("git", ["ls-tree", "HEAD", path], { encoding: "utf8" })) return null;
  return JSON.parse(execFileSync("git", ["show", "HEAD:" + path], { encoding: "utf8", maxBuffer: 1 << 26 }));
}
const previous = committed(file);
const previousLinks = committed("src/data/arena-models.json") ?? {};
const previousPrices = priceMap(committed("src/data/prices.json"));
// Without Arena, new prices can still change a pick, so check them against the ratings we have.
let outage = null;
const next = await importSnapshot().catch((error) => {
  if (!previous) throw error;
  outage = error;
  return previous;
});
function picksFor(snapshot, useCase, links, prices) {
  const board = snapshot?.boards[useCase.board];
  if (!board) return {};
  const { ranked } = rankModels(board.rows, links, prices);
  const picks = choosePicks(ranked, prices, (key) => monthlyCost(prices.get(key), 10, 2).total);
  return Object.fromEntries(
    Object.entries(picks).map(([kind, pick]) => [
      kind,
      pick && pick.key + (pick.effort ? ` (${pick.effort})` : ""),
    ]),
  );
}
const changes = useCases.flatMap((useCase) => {
  const before = picksFor(previous, useCase, previousLinks, previousPrices);
  const after = picksFor(next, useCase, links, prices);
  if (!after.top) throw Error("No priced models for " + useCase.slug);
  return Object.keys(after)
    .filter((kind) => before[kind] !== after[kind])
    .map((kind) => `- ${useCase.name}, ${kind}: \`${before[kind] ?? "none"}\` → \`${after[kind] ?? "none"}\``);
});
// These need a decision in arena-models.json: the highly rated, and any whose name matches a listed price.
const plain = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const listed = new Set([...prices.values()].flatMap((r) => [plain(r.name), plain(r.id.split("/").at(-1))]));
const unlinked = new Set(
  Object.values(next.boards).flatMap((board) =>
    board.rows.flatMap((r, i) => {
      const { name } = splitEffort(r.model);
      return name in links || (i >= valuePool * 2 && !listed.has(plain(name))) ? [] : [name];
    }),
  ),
);
const summary = [
  `### Use-case picks (${changes.length})`,
  ...(outage ? [`Arena could not be imported. These use its ratings from ${previous.checked}.`, ""] : []),
  ...changes,
  "",
  `### Rated models without a price link (${unlinked.size})`,
  ...[...unlinked].sort().map((name) => `- \`${name}\``),
  "",
].join("\n");
const stale = !previous || Date.parse(next.checked) - Date.parse(previous.checked) >= 7 * 86400000;
if (!outage && (!process.argv.includes("--scheduled") || changes.length || stale))
  writeFileSync(file, JSON.stringify(next, null, 1) + "\n");
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, "changed=" + (changes.length > 0) + "\n");
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, "\n" + summary);
if (process.env.RUNNER_TEMP) appendFileSync(process.env.RUNNER_TEMP + "/price-review.md", "\n" + summary);
console.log(summary);
if (outage) {
  console.error(outage);
  process.exitCode = 1;
}
