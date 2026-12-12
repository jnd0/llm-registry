# LLM Registry

Compare monthly language model API costs and explore a separate collection of dated benchmark results at **[llm-registry.com](https://llm-registry.com)**.

## Calculator and sponsorship

- The homepage uses a reviewed snapshot in `src/data/prices.json`. Run `npm run sync:prices` to fetch standard text rates. See the [models.dev license](public/models-dev-license.txt).
- Monthly USD estimates multiply input and output millions by their separate base rates. No cached rates, tier adjustments, media, tools or taxes. Positive rates only. Model keys include the provider to avoid mixing deployments. Provider marks are from Iconify Logos and belong to their owners.
- The Monday and manual workflow opens or refreshes a single rate review PR. Enable scheduled Actions and permission to open PRs in repository settings. Publication requires review, merge and deployment. The legacy metadata import stays manual to avoid silently changing the historical dataset.
- Set `CALCULATOR_SPONSOR_NAME` and `CALCULATOR_SPONSOR_URL` (HTTPS) at build time for one labelled placement with campaign tags. Remove both and rebuild to restore the /partners enquiry link. Neither sponsorship nor the related StartupPerks links affect directory ordering. No payment or click tracking service is required.
- The benchmark leaderboard lives at `/leaderboard`. Existing benchmark, comparison and model URLs remain available. The public score data has its own attribution and permissions. Confirm redistribution rights with the sources before licensing it.

## Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) |
| Styling | Tailwind CSS v4 + Shadcn UI |
| Data | Hybrid architecture (manifest + full data) |
| State | SWR for on-demand fetching |
| Charts | Recharts |
| Deployment | Cloudflare Pages |

### Data Loading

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
- [models.dev](https://models.dev) — Model metadata (MIT License)
- Provider-reported scores and third-party evaluation results

All data includes provenance tracking with source IDs, verification levels, and as-of dates.

## License

MIT License — see [LICENSE](LICENSE) for details.
