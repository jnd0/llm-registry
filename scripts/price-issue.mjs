import { readFileSync } from "node:fs";
import { reviewSummary } from "./price-review.mjs";

const { GITHUB_REPOSITORY: repo, GH_TOKEN: token, BASE, RUNNER_TEMP } = process.env;
const test = process.argv.includes("--test-alert");
if (!repo || !token) throw Error("Set GITHUB_REPOSITORY and GH_TOKEN");
const title = test ? "[Test] Simulated registry price change" : "Review registry API price and model updates";
const branch = "chore/price-snapshot";
const summary = test ? simulatedChange() : readFileSync(RUNNER_TEMP + "/price-review.md", "utf8");
const intro = test
  ? "**Test only.** Synthetic price change. No catalog or branch has been modified."
  : `[Review the validated changes and open a PR](https://github.com/${repo}/compare/${BASE}...${branch}?expand=1). Close this issue after merging.`;
const body = intro + "\n\n" + summary.slice(0, 60000);

async function api(path, method = "GET", data) {
  const res = await fetch("https://api.github.com/repos/" + repo + "/issues" + path, {
    method,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: data && JSON.stringify(data),
  });
  if (!res.ok) throw Error(`GitHub issue request failed (${res.status})`);
  return res.json();
}

function simulatedChange() {
  const before = JSON.parse(readFileSync("src/data/prices.json", "utf8"));
  const after = structuredClone(before);
  after.rates[0].input += 1;
  return reviewSummary(before, after);
}

// One open issue per pending snapshot. Notify again only on material changes.
const issues = await api(
  "?state=open&creator=" + (test ? repo.split("/")[0] : "github-actions%5Bbot%5D") + "&per_page=100",
);
const existing = issues.find((issue) => !issue.pull_request && issue.title === title);
const changes = (text) => text.slice(text.indexOf("### Added"));
const issue = existing ?? (await api("", "POST", { title, body }));
console.log(issue.html_url);
if (existing && changes(issue.body) !== changes(body)) {
  await api("/" + issue.number, "PATCH", { body });
  await api("/" + issue.number + "/comments", "POST", { body: "The pending snapshot changed. " + intro });
}
