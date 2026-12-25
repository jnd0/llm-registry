import { pathToFileURL } from "node:url";

const day = 86400000;
const staleSnapshot = (name, checked, now = Date.now()) =>
  now - Date.parse(checked) < 14 * day
    ? []
    : [`The default branch's ${name} snapshot is stale. Last check on ${checked}.`];

export function priceProblems(runs, checked, now = Date.now()) {
  const problems = [];
  const scheduled = runs.find((r) => r.event === "schedule" && r.conclusion === "success");
  if (!scheduled || !(now - Date.parse(scheduled.created_at) < 2 * day)) {
    problems.push("No successful scheduled refresh in the past 48 hours.");
  }
  const last = runs[0];
  if (last && last.conclusion !== "success") {
    problems.push(`[Latest refresh](${last.html_url}) ended with ${last.conclusion}.`);
  }
  return [...problems, ...staleSnapshot("price", checked, now)];
}

export async function checkPrices(api, base, notify) {
  const workflow = "update-models-dev.yml";
  const { workflow_runs } = await api(
    `actions/workflows/${workflow}/runs?branch=${encodeURIComponent(base)}&status=completed&per_page=50`,
  );
  async function checkedOn(file) {
    const { content } = await api(`contents/src/data/${file}?ref=${encodeURIComponent(base)}`);
    return JSON.parse(Buffer.from(content, "base64").toString()).checked;
  }
  // The refresh tolerates an Arena outage, so a green run does not prove the ratings are current.
  const problems = [
    ...priceProblems(workflow_runs, await checkedOn("prices.json")),
    ...staleSnapshot("Arena rating", await checkedOn("arena.json")),
  ];
  if (!notify) return problems;

  const title = "Registry price refresh needs attention";
  const issues = await api("issues?state=open&creator=github-actions%5Bbot%5D&per_page=100");
  const existing = issues.find((issue) => !issue.pull_request && issue.title === title);
  const body =
    problems.join("\n\n") +
    `\n\n[Inspect refresh runs](https://github.com/${process.env.GITHUB_REPOSITORY}/actions/workflows/${workflow}). This issue closes automatically after recovery.`;
  if (!problems.length) {
    if (existing) await api("issues/" + existing.number, "PATCH", { state: "closed" });
  } else if (!existing) {
    await api("issues", "POST", { title, body });
  } else if (existing.body !== body) {
    await api("issues/" + existing.number, "PATCH", { body });
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_REPOSITORY: repo = "jnd0/llm-registry", GH_TOKEN, BASE = "main" } = process.env;
  const notify = process.argv.includes("--notify");
  const problems = await checkPrices(
    async (path, method = "GET", data) => {
      const response = await fetch("https://api.github.com/repos/" + repo + "/" + path, {
        method,
        headers: {
          ...(GH_TOKEN && { Authorization: "Bearer " + GH_TOKEN }),
          "Content-Type": "application/json",
        },
        body: data && JSON.stringify(data),
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw Error(`GitHub ${method} ${path} returned ${response.status}`);
      return response.json();
    },
    BASE,
    notify,
  );
  console.log(problems.join("\n") || "Price refresh healthy");
  if (problems.length) process.exitCode = 1;
}
