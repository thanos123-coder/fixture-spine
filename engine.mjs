function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
function unique(rows, k) {
  let m = new Map();
  for (const r of rows) {
    let id = r[k];
    check((typeof id !== "string" || id.trim()) && !m.has(id), "Blank or duplicate " + k + " " + id);
    m.set(id, r);
  }
  return m;
}
function words(s) {
  return [
    ...new Set(
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
}
function nat(x, min = 0, max = 1e7) {
  check(
    Number.isSafeInteger(x) && x >= min && x <= max,
    "Expected integer between " + min + " and " + max + ", got " + x,
  );
  return x;
}
function single(a) {
  check(a.length === 1, "Supply exactly one settings row");
  return a[0];
}
function label(a) {
  return a.join(", ");
}
// Work in integer units of the finest input decimal. Only round when returning table values.
function decimalScale(values) {
  function parts(value) {
    const [digits, power = "0"] = String(value).split("e");
    const fraction = digits.split(".")[1] || "";
    return [digits.replace(".", ""), Number(power) - fraction.length];
  }
  let scale = 0;
  for (const v of values) scale = Math.max(scale, -parts(v)[1]);
  return {
    units(value) {
      const [digits, power] = parts(value);
      return BigInt(digits) * 10n ** BigInt(power + scale);
    },
    number(value) {
      const result = Number(String(value) + "e-" + scale);
      check(Number.isFinite(result), "Result too large. Rescale the input units.");
      return result;
    },
  };
}

export const example = {
  records: [
    { id: "user", parents: "" },
    { id: "cart", parents: "user" },
    { id: "order", parents: "user" },
    { id: "item", parents: "order" },
  ],
  cases: [
    { name: "shop", roots: "cart", priority: 3, required: true },
    { name: "pay", roots: "item", priority: 4, required: false },
  ],
  plan: [{ budget: 4 }],
};
export function analyze({ records, cases, plan }) {
  for (const row of records)
    check(
      row.id === row.id.trim() && !row.id.includes(","),
      "Use records identifiers without commas or leading and trailing spaces.",
    );
  let by = unique(records, "id"),
    budget = nat(single(plan).budget);
  unique(cases, "name");
  const precision = decimalScale(cases.map((c) => c.priority));
  const dependencies = new Map(records.map((r) => [r.id, words(r.parents)]));
  let missingChars = 0;
  let work = 0,
    all = cases.map((c) => {
      let stack = words(c.roots),
        seen = new Set(),
        missing = [];
      check(stack.length && c.priority > 0, "Supply roots and positive priority");
      while (stack.length) {
        check(++work < 300000, "Dependency limit");
        let key = stack.pop();
        if (seen.has(key)) continue;
        seen.add(key);
        if (!by.has(key)) {
          missingChars += key.length + 2;
          check(missingChars < 8e6, "Missing dependency report too large. Split the cases.");
          missing.push(key);
        } else {
          const parents = dependencies.get(key);
          check(work + stack.length + parents.length < 300000, "Dependency limit");
          for (let p of parents) stack.push(p);
        }
      }
      return { ...c, weight: precision.units(c.priority), ids: [...seen], missing: label(missing) };
    });
  let used = new Set(),
    coverage = [];
  function record(c, decision, extra) {
    coverage.push({
      name: c.name,
      required: c.required,
      decision,
      closureSize: c.ids.length,
      extra,
      missing: c.missing,
    });
  }
  let mandatory = all.filter((c) => c.required);
  for (let c of mandatory) for (let k of c.ids) if (by.has(k)) used.add(k);
  if (mandatory.some((c) => c.missing) || used.size > budget)
    return {
      summary: [{ status: "blocked", knownRows: used.size, budget }],
      comparison: [
        {
          method: "required cases blocked",
          greedyPriority: "",
          selectedPriority: "",
          gain: "",
          selectedRows: "",
        },
      ],
      selectedCases: [],
      recommendedManifest: [],
      recordImpact: [],
      caseImpact: [],
      blocked: mandatory.map((c) => ({
        name: c.name,
        missing: c.missing,
        needed: c.ids.length,
      })),
    };
  const locked = new Set(used);
  let todo = all.filter((c) => !c.required);
  for (let c of mandatory) record(c, "required", 0);
  check(todo.length * work <= 5e6, "Too many optional scenarios");
  while (todo.length) {
    let scored = todo.map((c) => ({
      c,
      extra: c.ids.filter((k) => !used.has(k)).length,
    }));
    let next = scored
      .filter((r) => !r.c.missing && r.extra + used.size <= budget)
      .sort((a, b) => {
        const diff = b.c.weight * BigInt(a.extra) - a.c.weight * BigInt(b.extra);
        return diff < 0n ? -1 : diff > 0n ? 1 : 0;
      })[0];
    if (!next) {
      for (let { c, extra } of scored) record(c, c.missing ? "missing" : "over budget", extra);
      break;
    }
    let { c, extra } = next;
    c.ids.forEach((id) => used.add(id));
    record(c, "included", extra);
    todo.splice(todo.indexOf(c), 1);
  }
  const current = new Set(
    coverage.filter((r) => ["required", "included"].includes(r.decision)).map((r) => r.name),
  );
  const score = (rows) => rows.reduce((n, r) => n + r.weight, 0n);
  const optional = all.filter((c) => !c.required && !c.missing);
  const exact =
    optional.length <= 18 &&
    2 ** optional.length * (1 + optional.reduce((n, c) => n + c.ids.length, 0)) <= 5000000;
  let greedy = score(all.filter((r) => current.has(r.name))),
    best = greedy,
    chosen = current,
    recordsUsed = used;
  if (exact) {
    const active = new Set(mandatory.map((c) => c.name));
    function branch(i, total) {
      if (i === optional.length) {
        if (total > best || (total === best && locked.size < recordsUsed.size)) {
          best = total;
          chosen = new Set(active);
          recordsUsed = new Set(locked);
        }
        return;
      }
      const c = optional[i],
        extra = c.ids.filter((id) => !locked.has(id));
      if (locked.size + extra.length <= budget) {
        extra.forEach((id) => locked.add(id));
        active.add(c.name);
        branch(i + 1, total + c.weight);
        active.delete(c.name);
        extra.forEach((id) => locked.delete(id));
      }
      if (extra.length) branch(i + 1, total);
    }
    branch(0, score(mandatory));
  }
  const impact = new Map(
    [...recordsUsed].map((id) => [id, { id, cases: 0, requiredCases: 0, priority: 0n }]),
  );
  const selected = all.filter((c) => chosen.has(c.name));
  for (const c of selected)
    for (const id of c.ids) {
      const r = impact.get(id);
      r.cases++;
      r.requiredCases += Number(c.required);
      r.priority += c.weight;
    }
  const caseImpact = selected.map((c) => {
    const exclusive = c.ids.filter((id) => impact.get(id).cases === 1).length;
    return {
      name: c.name,
      required: c.required,
      exclusiveRows: exclusive,
      sharedRows: c.ids.length - exclusive,
      releasableRows: c.required ? 0 : exclusive,
    };
  });
  const recordImpact = [...impact.values()].map(({ priority, ...r }) => ({
    ...r,
    priorityAtRisk: precision.number(priority),
  }));
  return {
    recordImpact,
    caseImpact,
    summary: [{ status: "candidate", rows: used.size, budget }],
    coverage,
    comparison: [
      {
        method: exact ? "exact" : "greedy only • search limit",
        greedyPriority: precision.number(greedy),
        selectedPriority: precision.number(best),
        gain: precision.number(best - greedy),
        selectedRows: recordsUsed.size,
      },
    ],
    selectedCases: all
      .filter((c) => chosen.has(c.name))
      .map(({ name, priority, required }) => ({ name, priority, required })),
    recommendedManifest: [...recordsUsed].map((id) => by.get(id)),
    manifest: [...used].map((k) => by.get(k)),
  };
}
