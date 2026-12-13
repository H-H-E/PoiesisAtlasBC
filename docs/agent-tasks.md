# Atlas work queue

Use this list when asked to continue developing Atlas without a narrower assignment. These are proposed tasks. Check the current branch, tests, issues and open changes before starting. Skip work already delivered. Keep one task ID per independently reviewable change where practical. For coordinated work, assign disjoint files and merge shared interfaces before dependent changes.

## First engineering tasks

| ID | Outcome | Acceptance test |
| --- | --- | --- |
| A1 | Version the subject pack contract and validate graph integrity. Start with `pipelines/compile.py` and `pipelines/test_compile.py`. | All four existing packs build. Fixtures reject missing fields, duplicate IDs, dangling endpoints and prerequisite cycles with actionable IDs. A same-grade prerequisite and a reciprocal related pair pass. |
| A2 | Make lesson and curriculum references agree in both directions. Use the lesson compiler and its catalogue. | A lesson with a missing or extra concept, a duplicate unit ID or a mismatched route fails. Every published lesson is reachable from its mapped concepts and links back to a valid concept. |
| A3 | Protect shared worksheets across releases. Add representative fixtures for each engine and the original fraction lab. | Compare against saved expected results from a known revision, independently verify answers and cover a non-default count, difficulty and multiple-choice mode where supported. A deliberate seed change fails the regression test. |
| A4 | Turn the manual journeys in [AGENTS.md](../AGENTS.md) into a browser test of the built export. | Check a subject switch, concept link, live lesson control, worksheet replay and both print states. Fail on missing assets or page errors. Document the command and keep tests independent of external services. |

For A1, start with `k-five → k-parts`, a real same-grade prerequisite. Add its reverse in a **temporary fixture** to test cycle rejection. Walk only the prerequisite subgraph and report the cycle path. The original fraction lab uses a different schema. Its `mixed`, `compare` and `add` fixtures should continue to pass.

## First complete teaching sequence

Use `8-fractions` as the shared example. The existing `adding-like-fractions` lesson teaches common units. The current `w:add-unlike` worksheet asks students to rename fractions. Make the step between them explicit. The following tasks can use separate candidate files until an integrator connects them.

| ID | Teacher outcome | Evidence of completion |
| --- | --- | --- |
| T1 · Practice | Choose a warm-up and a follow-up for one concept. | Offer `w:add-like` and `w:add-unlike` with distinct purposes. Preserve the current default and existing worksheet URLs. Validate all referenced IDs and explain the editorial mapping. |
| T2 · Misconceptions | Investigate a response such as 1/2 + 1/3 = 2/5. | Include two plausible explanations, a prompt that distinguishes them and possible next actions. Attach a supporting source or mark the pattern as hypothetical. Test each branch and an inconclusive response. |
| T3 · Discover | Find one useful, accessible teaching resource from the concept page. | Verify the destination and mathematical content. Record the original URL, creator, access requirements, duration if known, review date and reuse terms. Link out when redistribution rights are unclear. Provide a fallback for a broken link. |
| T4 · Interventions | Choose one support for the observed difficulty. | Connect the instructional suggestion to a specific source passage. Describe learners studied, limitations and a short progress check. Keep author suggestions separate from study findings and record actual review status. |
| T5 · Split grades | Teach two grades from one number-line activity. | Start from the fraction lab. Link each grade's task to a distinct objective and BC source. Provide separate exit questions, keys and a printable student view. Check that neither grade depends on completing the other's task. |

Before scaling, walk through the whole sequence from search to printed practice. Record uncovered concepts and unresolved review items. Keep new catalogue counts reproducible from source data.

## Batch workflow

This describes how to run future content work. The existing build compiles local files. No model provider or live job queue is required by the site.

1. **Scope a sample.** Define the task, concept IDs, allowed inputs, desired schema, review criteria and authorized budget. Start with one concept. Use local fixtures when testing orchestration.
2. **Track provenance.** Capture the source URL or repository revision, locator, access date, content hash and permitted use. Store only content that may be retained. Keep raw source material and candidate outputs outside the public checkout.
3. **Make work resumable.** Derive a stable job key from the task, concept ID, input hashes, model, prompt and schema versions. Reuse successful results. Track attempts, errors and costs separately. Bound retries and stop at the authorized budget.
4. **Separate writing from review.** Workers produce structured candidates without publishing credentials. Validate references, duplicates, numerical correctness and rights. A reviewer checks source support, grade fit, accessibility and cultural context. Record uncertainty explicitly. Agreement between models does not constitute educator review.
5. **Integrate accepted records.** Diff stable IDs against current sources, preserve existing human edits, run the relevant tests and rebuild twice to check deterministic content. Report accepted, deferred and rejected counts with reasons. Record the previous revision for rollback. Keep any private review notes out of Git.

## Handoff template

Copy this into the assignment or PR. Omit fields that do not apply.

```text
Task ID and teacher outcome
Base revision and files owned
Changes, affected IDs and a URL or seed to reproduce
Sources, reuse terms and review status
Tests run and results, including anything skipped
Remaining risks or blockers
Next action and acceptance check
```
