# Changes

## 0.2.0 · 15 December 2026

Added joint selection of overlapping case closures, including a separate recommended record manifest.

With a limit of three rows, two cases worth 6 each sharing all three records beat a single separate row worth 4.

Added impact by record and by selected case, with exact decimal priority comparisons and a smallest-manifest tie break.

When a single row earns 0.3 and two rows earn 0.2 plus 0.1, the result retains the single row with zero spurious gain. A shared parent stays allocated when one case is removed.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Build compact shareable reproductions of data bugs while preserving relationships and mandatory examples. Includes offline editing, example inputs, CLI, result exports and automated checks.
