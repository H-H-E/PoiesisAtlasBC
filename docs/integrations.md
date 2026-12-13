# Content and code provenance

The imports are snapshots. No source repository, production service, private API or credential is required to build. The public tree contains selected teaching records, pure generators, renderers and tests. Original application shells, accounts, learner state, server integrations and repository automation are excluded.

| Origin under H-H-E | Imported parts | Destination |
| --- | --- | --- |
| curriculum-atlas | Active math, science-k12, ela and socials packs from src/atlas/data | data/atlas |
| [mathexplained at f4da831](https://github.com/H-H-E/mathexplained/tree/f4da83165865f519406f8020c50f6727a1b7ee01) | All 38 lesson definitions, diagrams, runtime, numerical validation and HTML rendering | packages/explained |
| [problems at 6ad90f6](https://github.com/H-H-E/problems/tree/6ad90f6be06673ec988df0df600782bf230b2af8) | 99 families, exact-answer engine, domain loaders and test oracles | packages/problems |
| worksheet-weaver | 101 core and registry options, answer audit, figures, topic tests and the bundled 94-entry IB problem-type index | packages/weaver |
| [worksheet-universe at cd55c1d](https://github.com/H-H-E/worksheet-universe/tree/cd55c1dbd86a465bf862bfe15b70c089bb1df1c3) | Five canonical worksheet generators, schema and invariant checks | packages/universe |
| palgebra | Five equation constructors adapted to injected seeded randomness | packages/practice/palgebra.ts |
| math-fact-fun-factory | Six arithmetic fact pools without player history | packages/practice/facts.ts |

## Editorial boundaries

The four packs retain stable IDs, teaching examples, assessment guidance, typed links and official source URLs. Omitted fields include legacy payloads, full provincial statements and duplicated source text. The graph has 378 inferred prerequisite edges in mathematics. Connections in other subjects are non-gating. Cultural learning prompts should be handled as contextual discussion with local guidance. No learner profile or automated mastery score is produced.

Provincial curriculum © Province of British Columbia. This independent project has no provincial endorsement. Original links point to the curriculum for authoritative wording. The Math Explained source commit in the lesson index identifies its historical math snapshot. The compiler uses the shared Atlas math data for relationships. The source snapshot and imported graph agreed on every prerequisite and recommended preparation pair at integration.

The IB catalogue bundled by Worksheet Weaver and Common Core identifiers are internal source metadata. They do not determine BC alignment. Worksheet suggestions are maintained separately in apps/web/app/links.ts. Some generators cover overlapping skills but differ in explanation style, question construction, or available controls. Every option is namespaced by origin. The original fraction lab retains its earlier seeds.

## Maintenance

Review changes to the source packs before importing them. Match node IDs to source statements through alignments, retain unique provincial URLs and check every endpoint. For a generator update, retain the upstream tests, update the common adapter in apps/web/app/library.ts, and compare deterministic output before releasing. Run pnpm check from the root. The integration suite replays the default eight-question set for every option, parses its formulae and checks all direct worksheet links. It also checks Palgebra equations by substitution. This is a sample, not a proof of correctness for every possible seed or an educator review.

The Poiesis Problems MIT license and upstream notices are retained in [packages/problems](../packages/problems). See the [Math Explained notices](../packages/explained/THIRD_PARTY_NOTICES.md) for original source attribution. Font licences are copied alongside the lesson fonts at compile time. Third-party licences apply to their respective components.
