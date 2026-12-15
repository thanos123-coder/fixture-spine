# Fixture Spine

Engineering and data · Product report · Version 0.2.0 · 15 December 2026

**Build compact shareable reproductions of data bugs while preserving relationships and mandatory examples.**

## Who would open it

A QA engineer needs a portable dataset for two scenarios that share a customer and products. A row budget of six should count shared parents just once.

## Maximize covered priority per fixture

A small fixture is worth keeping when it reproduces the most important failures without breaking relationships. The existing per-row priority heuristic can choose one cheap case first and then miss two high-priority cases sharing an expensive parent chain.

Added joint selection of overlapping case closures, including a separate recommended record manifest.

Select `comparison` in **Results**. Compare selectedPriority with the greedy result. Export recommendedManifest and review selectedCases for the chosen complete closures. A blocked method means a mandatory case needs attention first.

**Worked example** — With a limit of three rows, two cases worth 6 each sharing all three records beat a single separate row worth 4.

## Research and comparison

* [Greenmask · Database subsets](https://www.greenmask.io/docs/greenmask/database_subset) — A filtered subset needs relationship information to collect related records. Special relationships and missing references require explicit treatment.

* [Fixturize · Referentially intact extraction](https://github.com/boringSQL/fixturize) — Root selection and foreign-key traversal determine which rows must accompany a test case. The cost of combining two cases depends on their overlap.

A live database tool can extract real records using its schema. Here the user supplies a relationship graph without any payloads. Planning the best combination of closures before extraction can reduce unnecessary data movement and improve the usefulness of a reproducer.

## Design and verification for version 0.2

Produce an exact comparison on small sets of optional scenarios, including a separate recommended row manifest and the priority gained over the greedy plan. Report required-case failures up front and distinguish heuristic-only cases.

Keep the existing cycle-safe closure computation. Start with the union of mandatory records and branch on complete optional cases. Track each selected record once and remove only branch-local additions when backtracking. Maximize total represented priority, then prefer fewer records. Guard the work by closure membership count and optional set size.

**Check this case** — With a three-row cap, case X needs a single separate row worth 4, while Y and Z need the same three rows and are worth 6 each. Greedy takes X, but joint selection covers 12. If those three rows include a missing parent, neither Y nor Z can be claimed. A mandatory cycle that closes is valid.

Priority is additive per case, and the budget counts record IDs. Real row size, downstream references and de-identification must be addressed before sharing any fixture.

**Implementation limits** — The exact branch search is limited to 18 optional cases and five million estimated operations. Counted IDs do not measure storage or disclosure risk.

## Follow-up review

Added impact by record and by selected case, with exact decimal priority comparisons and a smallest-manifest tie break.

Use recordImpact to see how many selected cases depend on a row. Check caseImpact for the rows that could be released by dropping one optional case while keeping all other selections.

**Regression case** — When a single row earns 0.3 and two rows earn 0.2 plus 0.1, the result retains the single row with zero spurious gain. A shared parent stays allocated when one case is removed.

Releasable counts describe one removal at a time. Row counts do not measure serialized bytes, and per-record priorities overlap.

## Alternate example · The fixture budget shrinks

Reduce the budget from 4 rows to 3. Shop keeps cart and user, leaving only one slot for the two extra rows Pay needs.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `coverage` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Compare closure size with extra rows. Required cases can have zero extra rows because their records have already been reserved.

## Why build a separate tool

Select additional rows within a scenario budget and expose missing parents in a portable review manifest before extracting data.

Try that task with [TonicAI/condenser](https://github.com/TonicAI/condenser) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`database subset stars:>=1000`](https://github.com/search?type=repositories&q=database+subset+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`database subsetting stars:1..999`](https://github.com/search?type=repositories&q=database+subsetting+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`records`** — id is unique and parents lists comma-separated IDs needed by the row. The id field cannot contain commas or leading or trailing whitespace.

* **`cases`** — name labels a scenario, roots lists its required rows, priority weights benefit and required locks inclusion.

* **`plan`** — One row supplies the row budget.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Walk each dependency closure with a visited set. Preserve missing IDs. Union mandatory closures first and explain infeasibility. Rank optional complete scenarios by priority per additional row and admit those that fit.

## What to do with the result

Send the manifest and coverage ledger to the fixture author. Repair missing parent links and rerun before extracting any data.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`records`** — `id` (string), `parents` (string)

* **`cases`** — `name` (string), `roots` (string), `priority` (number), `required` (boolean)

* **`plan`** — `budget` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`recordImpact`** · 4 → 2 rows. `id`, `cases`, `requiredCases`, `priorityAtRisk`.

* **`caseImpact`** · 2 → 1 rows. `name`, `required`, `exclusiveRows`, `sharedRows`, `releasableRows`.

* **`summary`** · 1 → 1 rows. `status`, `rows`, `budget`.

* **`coverage`** · 2 → 2 rows. `name`, `required`, `decision`, `closureSize`, `extra`, `missing`.

* **`comparison`** · 1 → 1 rows. `method`, `greedyPriority`, `selectedPriority`, `gain`, `selectedRows`.

* **`selectedCases`** · 2 → 1 rows. `name`, `priority`, `required`.

* **`recommendedManifest`** · 4 → 2 rows. `id`, `parents`.

* **`manifest`** · 4 → 2 rows. `id`, `parents`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Only supplied edges count. This method neither extracts nor anonymizes data. The optional ordering is greedy.

## Acceptance cases

A shared parent counts once. A cycle terminates. A missing required ancestor blocks approval.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Deduplicates parent
* Cycles terminate
* Missing locked root
* Required closure size is distinct from additional optional rows
* Overlapping case closures can defeat a single priority ratio
* Mandatory missing parent blocks any recommendation
* Optional missing rows are excluded and free scenarios included
* Tied decimal priority retains the smaller manifest
* Dropping a case cannot free dependencies used by retained coverage
* List references cannot silently select another records identifier

## Pilot before broader release

Compare final fixture size and scenario coverage with independent exports of every case.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
