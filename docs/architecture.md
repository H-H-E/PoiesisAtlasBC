# One concept graph, five teacher tools

## Pilot boundary

The source of truth is data/fractions.json. The compiler validates unique IDs, grade assignments and backward links, adds official curriculum URLs and emits a deterministic manifest. The three IDs select browser-side math generators. The pilot sequence is an editorial suggestion. Earlier topics are useful review, not formally required prerequisites.

The public site can be served from static storage. All computation after loading is local. Builds require Python and Node. There are no background jobs or private endpoints in the web app.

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

Replace the closed pilot map with a versioned concept schema and generator registry. Validate references and cycle detection independently of grade order. Use the three pilot concepts as regression fixtures. Add one reviewed external resource and one source-backed misconception before expanding topic coverage.
