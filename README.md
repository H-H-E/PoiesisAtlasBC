# Poiesis Atlas BC

A static teaching library for British Columbia. Search K–12 concepts, work through an interactive lesson, or print classroom practice. No account, model API or student records are needed.

| Subject | Concepts | Connections |
| --- | ---: | ---: |
| Mathematics | 281 | 486 |
| Science | 432 | 221 |
| English Language Arts | 109 | 117 |
| Social Studies | 232 | 165 |
| **Total** | **1,054** | **989** |

## Run locally

Use Node 24, Python 3.11+ (available as python3) and pnpm 11.25.0.

```sh
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm dev
```

Start at [localhost:3000](http://localhost:3000). Open [fraction operations](http://localhost:3000/?concept=8-fractions), try the interactive model and build a worksheet. Copy the worksheet URL to reproduce its settings. The key is hidden on load. Choose **Show answers** before printing a teacher copy.

| View | Includes |
| --- | --- |
| Curriculum | Subject, grade and keyword filters, examples, checks, guidance, connected concepts and provincial source links |
| Interactive lessons | 38 locally compiled Math Explained lessons with manipulable diagrams |
| Worksheets | 216 options from five engines with seeded generation and printable keys |
| Fraction lab | Original Grade 6–8 worksheets and split-grade number-line activity |

The 216 options include alternate approaches to the same skill and some advanced mathematics beyond K–12. The 59 direct worksheet links are editorial suggestions. Use the separate worksheet search for the full library. Curriculum mappings and teaching suggestions await educator review. A correct arithmetic check does not establish grade suitability.

## Build and verification

- `pnpm content` validates subject packs and regenerates lesson HTML, browser bundles, fonts and data files. Rerun after editing source content.
- `pnpm test` runs generator tests, cross-project integration checks and Python tests.
- `pnpm build` compiles content and exports the static Next.js app to `apps/web/out`.
- `pnpm check` runs the tests and production build. GitHub Actions runs it on pushes and pull requests.

To preview the export, run `python3 -m http.server 8080 --directory apps/web/out`. Serve the entire output at the root, preserving nested lesson index.html files and query strings.

## Continuing development

Start with [AGENTS.md](AGENTS.md) for source locations, compatibility rules and verification commands. The [agent work queue](docs/agent-tasks.md) lists proposed tasks, acceptance tests and a handoff template. See [integration notes and attribution](docs/integrations.md) and [architecture](docs/architecture.md) for background.
