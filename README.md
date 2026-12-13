# Poiesis Atlas BC

A teacher-facing atlas of BC curriculum concepts, common errors, practice and instructional supports. Content processing happens before publication. Teachers can use the static site without an account, student records or a model API.

## Run the fractions pilot

Use Node 24, Python 3.11+ (available as python3) and pnpm 11.25.0. Python uses the standard library.

```sh
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
pnpm dev
```

Visit http://localhost:3000. Select a grade, generate a set and print it. Showing answers changes the printout to a key. A set number reproduces the same questions for the same topic and generator version.

| Command | Result |
| --- | --- |
| pnpm content | Validate data/fractions.json and regenerate the web manifest |
| pnpm test | Run Python release tests and TypeScript arithmetic checks |
| pnpm build | Compile content and export the Next.js site to apps/web/out |
| pnpm check | Run tests and the production build |

Run pnpm content after editing pilot records during development. To preview the export, use `python3 -m http.server 8080 --directory apps/web/out`.

## What's here

- [Teacher app](apps/web/app) with three fraction topics, suggested diagnostic prompts, BC curriculum links and a shared number-line activity.
- [Practice package](packages/practice) with deterministic mixed-number, comparison and addition generators.
- [Content compiler](pipelines/compile.py) with a small, closed set of allowed grade and generator mappings.
- [Architecture and next milestones](docs/architecture.md).

The examples are original drafts. Grade placement is an editorial mapping. Follow each curriculum link for the provincial wording. The prompts illustrate possibilities and cannot diagnose a learner. No third-party resource catalogue or research review has been published.

## Contributing

Read [AGENTS.md](AGENTS.md) for the verification workflow. Please keep examples fictional and report generator issues with the topic, set number and expected result.
