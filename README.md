# LLM Registry

Estimate monthly API bills and compare language model prices, features and limits at **[llm-registry.com](https://llm-registry.com)**.

## API pricing and model comparison

- The calculator, comparison, search and model pages use one snapshot in `src/data/prices.json`. Run `npm run sync:prices` to fetch positive text rates, capabilities, release dates and token limits. The site flags checks older than 14 days. See the [models.dev license](public/models-dev-license.txt).
- The calculator accepts token totals or monthly request counts with average tokens per request. Share a comparison to preserve the volumes and provider-scoped model IDs. Links recalculate against the latest reviewed snapshot. A CSV export captures the rates and dates for every matching row, including rows beyond the visible page. Choose **Selected only** to export a shortlist.
- Each provider has a static page at `/pricing/{provider}` with the full set of its rates. Carry a shortlist to the main calculator for a cross-provider comparison. Each deployment has a page at `/models/{provider}/{api-id}`. The comparison at `/compare` uses the same token volumes and up to six deployments. DeepSeek’s off-peak rates are labelled in the UI and export. Recheck [peak pricing](https://api-docs.deepseek.com/quick_start/pricing/) when reviewing rate changes.
- Monthly USD estimates multiply input and output millions by their separate base rates. No cached rates, tier adjustments, media, tools or taxes. Positive rates only. Model keys include the provider to avoid mixing deployments. Provider marks are from Iconify Logos and belong to their owners.
- The homepage counts models using the canonical ID from models.dev. Listings without a canonical ID are counted separately. Each API retains its own price, limits and share link. Where several listings share a canonical ID, a model page shows prices for the same workload across hosts and service tiers.

## Best model by use case

- `/best-for` compares picks for frontend, coding agents, everyday work, business agents, legal, biotech, healthcare, finance, long documents and writing. Each guide recalculates its picks for the visitor's volume and budget. Model pages show where a model is a pick.
- Ratings come from [Arena's open dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset) (CC BY 4.0, attribution required). Run `npm run sync:arena` to refresh `src/data/arena.json`. The daily price workflow also runs it, and proposes an update when a pick changes or the snapshot is a week old.
- `src/lib/picks.ts` holds the ranking rules and `src/lib/use-cases.ts` the copy. Keep commercial input out of both.
- `src/data/arena-models.json` links an Arena model name, without its effort level, to one price. Add a link only after checking the version and provider, and prefer a dated deployment over a rolling alias. Use `null` for a model its provider has retired, even if a price is still listed elsewhere. The sync lists models that have none if they rate highly or their name matches a listed price.
- The Vals results under "A second opinion" are dated and maintained by hand. Vals does not publish reuse terms, so link to its pages and do not copy its tables.

## Following releases

- The homepage highlights recent releases from four different providers. **View all** sorts the directory by release date. Subscribe at [releases.xml](https://llm-registry.com/releases.xml) for the latest 50 distinct dated releases. A partial date is treated as unknown.
- The price workflow checks models.dev daily at 02:17 UTC after it reaches the default branch. It checks the providers in `src/lib/pricing.ts`, with Alibaba Cloud limited to Qwen. Only non-deprecated text APIs with positive input and output prices are eligible.
- Changes produce a summary of additions, removals, price changes and other updates. A single review branch is updated. Unchanged data only needs a date refresh after seven days. To force a check locally, run `npm run sync:prices`.
- The workflow pushes validated changes to the bot-owned `chore/price-snapshot` branch and opens a GitHub issue with the diff summary and a PR link for material price changes or a changed use-case pick. Date-only and rating-only updates skip the issue. Changed proposals update that issue and add a notification comment. Close it once published. The repository disallows Actions from opening PRs. Review and merge to publish. Never edit the bot branch directly. Rate changes retain earlier observations for the same deployment in `src/data/price-history.json`.
- A separate health workflow checks after refresh runs, on pushes to main and daily at 09:43 UTC. It opens one issue for failed runs, a missing successful schedule for 48 hours or a price or Arena snapshot at least 14 days old, and closes it on recovery. Both schedules rely on GitHub Actions. An independent monitor can run `node scripts/price-health.mjs` outside Actions without a token on this public repository. It exits nonzero on problems and never writes to GitHub without `--notify`.
- Google lists introductory pricing through December 31 for [Gemini Flash](https://aistudio.google.com/docs/pricing#gemini-3.8-flash). The calculator uses the January 2027 standard rates already supplied by models.dev and labels the transition.

## Deployment and actions

Cloudflare Pages routes the production pages.dev and www aliases to the apex with permanent redirects. Attach www to Pages and point its proxied CNAME at llm-registry.pages.dev. Previews keep their own origin.

Sponsorship enquiries are paused. No campaign runs by default. To sell one labelled placement per use-case guide, set `USE_CASE_SPONSORS` at build time, for example `{"legal":{"name":"Brand","url":"https://example.org"}}`. An unknown guide or a non-HTTPS link fails the build. Calculator shares, benchmark shares, CSV downloads and optional sponsor clicks send a fixed event name to the same origin. The Analytics Engine dataset stores the action and a count, without URLs, selections or identifiers. Events measure interactions, not unique visitors. To review totals for the last week, query the Workers Analytics Engine SQL API.

```sql
SELECT blob1 AS action, SUM(_sample_interval * double1) AS events
FROM registry_actions WHERE timestamp > NOW() - INTERVAL '7' DAY GROUP BY blob1
```

## Benchmark research

`src/data/card-results.ts` holds scores copied from model cards and system cards since mid-2026. Each report names a benchmark, a source in `sources.ts`, a date and the test settings. Record one figure per model and benchmark. Prefer the newest one from the model's own maker, otherwise use another card and say whose in the note. Set `independent` only for an independent evaluator's run or the benchmark's official leaderboard. Google's cards link to a methodology page that says who ran each test. Give each benchmark version its own entry, as versions are not comparable.

`npm run sync:arena` also imports the five Arena benchmarks for models listed in both `arena-models.json` and `model-links.json`. The daily workflow checks them but only proposes an update when a guide pick changes or the snapshot is a week old. Text and vision use Arena's style-controlled ratings. Models without both links keep their older ratings, some of which have no date, so a board can mix current and historical ratings.

Category and domain pages compare the best measured configuration in each model family on each test, with at least two families required. Ties between families share the lead. Ties within a family use the first configuration in registry order. Category comparison tables require three measured tests per configuration and sort by test count, excluding estimates, family proxies and composite indexes.

**Leaderboard API migration (PR #9)**

In the leaderboard API, categories expose `leaders`, `qualified` and `insufficient`. The mixed-test `leaderboard` array is empty for categories. Global ranks use coverage and the former `average` is null. See `rankingBasis` on each response. Each leader’s `modelId` identifies the exact configuration, `participants` counts distinct families, and `asOfDate` can be null.

Benchmark pages with at least three distinct base models with measured results (including their variants) are indexed and included in the sitemap. Smaller samples remain accessible with noindex and follow. Linked historical URLs redirect permanently to the deployment in `src/data/model-links.json`. Check version, provider and test configuration before adding an alias. Keep aliases after delisting so their destinations still serve archived benchmarks without a current estimate.

[Best coding model for up to $100/month](https://llm-registry.com/best-coding-model-under-100) compares SWE-bench Verified scores for an adjustable monthly workload. The budget view considers exact price matches on the listed host with recorded provider or verified scores. It excludes community runs and estimates. Ratings from different dates and test settings may not be comparable. Existing benchmark and model URLs remain available. Old score comparisons with `?models=` or `?category=` open `/archive/compare`. The public score data has its own attribution and permissions. Confirm redistribution rights with the sources before licensing it.

## Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) |
| Styling | Tailwind CSS v4 + Shadcn UI |
| Data | Hybrid architecture (manifest + full data) |
| State | SWR for on-demand fetching |
| Charts | Recharts |
| Deployment | Cloudflare Pages |

### Archive data loading

- **Registry Manifest** (~50KB) — Lightweight model list for discovery
- **Full Model Data** (~870KB) — Complete specs and benchmarks (used where needed)
- **Score Files** (<1KB each) — On-demand score loading per model

See [`docs/SCALABLE_ARCHITECTURE.md`](docs/SCALABLE_ARCHITECTURE.md) for complete documentation.

## Getting Started

```bash
bun install --frozen-lockfile
bun run generate:manifest
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Commands

| Command | Purpose |
|---------|---------|
| `bun run import:models-dev` | Import metadata from models.dev |
| `bun run generate:manifest` | Generate registry manifest |
| `bun run validate:data` | Validate registry integrity |
| `bun run validate:data:strict` | Strict validation (CI parity) |
| `bun run report:coverage` | Category and benchmark coverage report |
| `bun run test` | Run test suite |

## Build

Run `npm run build:cf` with Bun installed. Serve the static export from `dist` on Cloudflare Pages. The Pages redirect file maps the legacy catalog URL to the JSON endpoint.

## API

REST API available at `/api/v1/`:

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/models.json` | List all models |
| `GET /api/v1/models/[id]` | Model details |
| `GET /api/v1/benchmarks` | List benchmarks |
| `GET /api/v1/scores` | Query scores |
| `GET /api/v1/leaderboards/[category]` | Category rankings |
| `GET /api/v1/export` | Export data |

Responses are static. Filter JSON locally. [API docs](https://llm-registry.com/api-docs).

## Methodology

- Normalized scores (0–100) across all benchmarks; lower-is-better metrics are inverted.
- Compare defaults to strict shared-benchmark analysis for fair deltas.
- Leaderboard supports Coverage-Assisted mode; use `coverageMode=strict` for measured scores only.
- Full methodology: [`/about`](/about)

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
├── components/
│   ├── dashboard/          # Leaderboard, compare, and data viz
│   └── ui/                 # Shadcn UI components
├── data/
│   ├── models.ts           # Model definitions and scores
│   ├── benchmarks.ts       # Benchmark taxonomy and metadata
│   ├── aa-overrides.ts     # Artificial Analysis data imports
│   ├── sources.ts          # Data source registry
│   └── changelog.ts        # Version history
├── lib/
│   ├── registry-data.ts    # Data processing and queries
│   └── leaderboard-query.ts # Leaderboard filtering logic
├── types/                  # TypeScript type definitions
└── scripts/                # Data validation and import scripts
```

## Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Data Attribution

- [Artificial Analysis](https://artificialanalysis.ai/) — Imported score overrides with explicit attribution
- [Arena](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset) — Use-case ratings and agent task costs (CC BY 4.0)
- [models.dev](https://models.dev) — Model metadata (MIT License)
- Provider-reported scores and third-party evaluation results

All data includes provenance tracking with source IDs, verification levels, and as-of dates.

## License

MIT License — see [LICENSE](LICENSE) for details.
