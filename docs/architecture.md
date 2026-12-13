# One concept graph, five teacher tools

## Current release

Python validates and compiles the four curriculum packs into separate static files. The browser loads one subject at a time. Math Explained consumes the same mathematics graph for lesson navigation. The lesson compiler checks the content and generates 38 self-contained lesson pages sharing local JavaScript, CSS and fonts.

The teacher app loads the worksheet builder on demand. Its adapter gives five generator sources a common question, answer, hint and worked-solution interface. Original assessment oracles stay with their engines. The fraction pilot is still available as a distinct split-grade lab.

See [integrations](integrations.md) for provenance, coverage limits and verification.

## Planned modules

| Surface | Next usable release | Acceptance check |
| --- | --- | --- |
| Misconceptions | Search observed answers and follow diagnostic branches | Every hypothesis has an alternate explanation and a discriminating prompt |
| Discover | Filter external resources and permitted video segments by concept | Show source, access conditions, review date and broken-link status |
| Practice | Add targeted parameter ranges, question banks and worked keys | Independently check solutions, layouts and reproducibility |
| Split grades | Combine reviewed grade pairs into shared sequences | Trace each grade goal to a source and preserve separate assessment tasks |
| Interventions | Connect classroom supports to studies | Display populations, evidence limits and human review status |

## Batch processing design

1. Register source URL, access date, usage rights and content hash. Keep restricted material out of the public tree.
2. Give each job an idempotency key derived from source hash, task, model, prompt and schema versions. Track attempts and cost separately. Reuse accepted results.
3. Store proposals outside the release directory. Attach source spans to claims. Label synthetic questions and hypothetical errors explicitly.
4. Run independent arithmetic checks, link validation and duplicate detection. Send uncertain mappings, research claims and suggested interventions to editorial review.
5. Compile accepted records into versioned static shards and search indexes. Record the release manifest and retain the previous release for rollback.

Keep curriculum statements distinct from interpretations. Model agreement alone is insufficient evidence. A future agent runner should write candidate data only and have no repository publishing credentials.

## Next engineering milestone

Version the shared concept schema and extend the reviewed concept-to-generator crosswalk. Validate references and cycle detection independently of grade order. Use the three pilot concepts as regression fixtures. Add one reviewed external resource and one source-backed misconception before expanding topic coverage.
