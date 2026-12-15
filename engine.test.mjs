import test from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("deduplicates parent", () => {
  const x = structuredClone(example);
  assert.equal(analyze(x).coverage[1].extra, 2);
});
test("cycles terminate", () => {
  const x = structuredClone(example);
  x.records[0].parents = "cart";
  assert.equal(analyze(x).manifest.length, 4);
});
test("missing locked root", () => {
  const x = structuredClone(example);
  x.records.shift();
  assert.equal(analyze(x).summary[0].status, "blocked");
});

test("Required closure size is distinct from additional optional rows", () => {
  const x = structuredClone(example);
  const y = analyze(x).coverage;
  assert.deepEqual(
    y.map((c) => [c.closureSize, c.extra]),
    [
      [2, 0],
      [3, 2],
    ],
  );
  x.records[0].parents = "cart";
  assert.equal(analyze(x).coverage[0].closureSize, 2);
});

test("overlapping case closures can defeat a single priority ratio", () => {
  const records = ["a", "b", "c", "x"].map((id) => ({ id, parents: "" }));
  const cases = ["x", "a,b,c", "a,b,c"].map((roots, i) => ({
    name: "case" + i,
    roots,
    required: false,
    priority: i ? 6 : 4,
  }));
  const y = analyze({ records, cases, plan: [{ budget: 3 }] });
  assert.equal(y.comparison[0].gain, 8);
  assert.deepEqual(y.recommendedManifest.map((r) => r.id).sort(), ["a", "b", "c"]);
});
test("mandatory missing parent blocks any recommendation", () => {
  const x = structuredClone(example);
  x.records.shift();
  const y = analyze(x);
  assert.deepEqual(y.recommendedManifest, []);
  assert.match(y.comparison[0].method, /blocked/);
});
test("optional missing rows are excluded and free scenarios included", () => {
  const x = structuredClone(example);
  x.cases.push(
    { name: "other", required: false, priority: 99, roots: "missing" },
    { name: "again", required: false, roots: "user", priority: 1 },
  );
  assert.deepEqual(
    analyze(x).selectedCases.map((r) => r.name),
    ["shop", "pay", "again"],
  );
  x.plan[0].budget = 2;
  assert.deepEqual(
    analyze(x).selectedCases.map((r) => r.name),
    ["shop", "again"],
  );
});

test("tied decimal priority retains the smaller manifest", () => {
  const x = {
    records: ["a", "b", "c"].map((id) => ({ id, parents: "" })),
    cases: [
      { name: "A", roots: "a", priority: 0.3, required: false },
      { name: "B", roots: "b,c", priority: 0.2, required: false },
      { name: "C", roots: "b,c", priority: 0.1, required: false },
    ],
    plan: [{ budget: 2 }],
  };
  const r = analyze(x);
  assert.deepEqual(
    r.recommendedManifest.map((v) => v.id),
    ["a"],
  );
  assert.equal(r.comparison[0].gain, 0);
});
test("dropping a case cannot free dependencies used by retained coverage", () => {
  const r = analyze(example);
  assert.deepEqual(
    r.recordImpact.find((v) => v.id === "user"),
    { id: "user", cases: 2, requiredCases: 1, priorityAtRisk: 7 },
  );
  assert.deepEqual(
    r.caseImpact.map((v) => v.releasableRows),
    [0, 2],
  );
});

test("list references cannot silently select another records identifier", () => {
  for (const bad of ["ref ", "ref,part", " ref"]) {
    const x = structuredClone(example);
    x.records[0].id = bad;
    assert.throws(() => analyze(x), /commas|spaces/);
  }
});
