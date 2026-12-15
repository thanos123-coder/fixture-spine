# Fixture Spine

Build compact shareable reproductions of data bugs while preserving relationships and mandatory examples.

A QA engineer needs a portable dataset for two scenarios that share a customer and products. A row budget of six should count shared parents just once.

## Maximize covered priority per fixture

Added joint selection of overlapping case closures, including a separate recommended record manifest. With a limit of three rows, two cases worth 6 each sharing all three records beat a single separate row worth 4.

Added impact by record and by selected case, with exact decimal priority comparisons and a smallest-manifest tie break.

![Fixture Spine offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `comparison` in Results. Compare selectedPriority with the greedy result. Export recommendedManifest and review selectedCases for the chosen complete closures. A blocked method means a mandatory case needs attention first.

Use recordImpact to see how many selected cases depend on a row. Check caseImpact for the rows that could be released by dropping one optional case while keeping all other selections.

The exact branch search is limited to 18 optional cases and five million estimated operations. Counted IDs do not measure storage or disclosure risk. Releasable counts describe one removal at a time. Row counts do not measure serialized bytes, and per-record priorities overlap.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**The fixture budget shrinks** — Reduce the budget from 4 rows to 3. Shop keeps cart and user, leaving only one slot for the two extra rows Pay needs.

Choose **Compare examples** to load the second case and inspect `coverage`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Compare closure size with extra rows. Required cases can have zero extra rows because their records have already been reserved.

## Input reference

- **`records`** · id is unique and parents lists comma-separated IDs needed by the row. The id field cannot contain commas or leading or trailing whitespace.
  
  Headers — `id`, `parents`
- **`cases`** · name labels a scenario, roots lists its required rows, priority weights benefit and required locks inclusion.
  
  Headers — `name`, `roots`, `priority`, `required`
- **`plan`** · One row supplies the row budget.
  
  Headers — `budget`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `recordImpact` · 4 sample rows
- `caseImpact` · 2 sample rows
- `summary` · 1 sample rows
- `coverage` · 2 sample rows
- `comparison` · 1 sample rows
- `selectedCases` · 2 sample rows
- `recommendedManifest` · 4 sample rows
- `manifest` · 4 sample rows

First row of `comparison` from the included example

```json
{
  "method": "exact",
  "greedyPriority": 7,
  "selectedPriority": 7,
  "gain": 0,
  "selectedRows": 4
}
```

Send the manifest and coverage ledger to the fixture author. Repair missing parent links and rerun before extracting any data.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv comparison
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace records=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `fixture-spine --demo`. Remove it with `npm uninstall --global fixture-spine`.

## Method and limits

Walk each dependency closure with a visited set. Preserve missing IDs. Union mandatory closures first and explain infeasibility. Rank optional complete scenarios by priority per additional row and admit those that fit.

Only supplied edges count. This method neither extracts nor anonymizes data. The optional ordering is greedy.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
