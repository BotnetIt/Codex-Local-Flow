import { summarize } from "./output.mjs";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { run } from "./run.mjs";

// Synthetic stable workloads. No model, clinic state or credentials involved.
const js = (source) => [process.execPath, "-e", source];
const jobs = [
  js(
    "for(let i=1;i<=700;i++)console.log('verified module '+i);console.log('700 passed')",
  ),
  js(
    "for(let i=0;i<120;i++)console.error('warning: fixture A');console.error('warning: fixture B')",
  ),
  js(
    "for(let i=0;i<300;i++)console.log('loading fixture '+i);console.error('before\\nerror: invalid test field\\nafter');process.exitCode=4",
  ),
];
const start = performance.now();
const baseline = jobs.map((a) =>
  spawnSync(a[0], a.slice(1), { maxBuffer: Infinity }),
);
const before = performance.now() - start;
const report = await run([jobs]);
const after = performance.now() - start - before;
let bytes = 0;
for (const [i, b] of baseline.entries()) {
  assert.equal(report.steps[i].code, b.status);
  for (const stream of ["stdout", "stderr"]) {
    const saved = fs.readFileSync(
      join(".codex-local", report.run, i + 1 + "." + stream),
    );
    assert.ok(saved.equals(b[stream]));
    bytes += saved.length;
  }
}
assert.deepEqual(
  report.steps[1].stderr.issues.map((x) => x.count),
  [120, 1],
);
assert.deepEqual(
  report.steps[2].stderr.context.map((x) => x[1]),
  ["before", "error: invalid test field", "after"],
);
const size = Buffer.byteLength(JSON.stringify(report) + "\n");
assert.ok(size < bytes);
const comparison = {
  before: { ms: Math.round(before), bytes, calls: jobs.length },
  after: { ms: Math.round(after), bytes: size, calls: 1 },
  commands: jobs.length,
  rawIdentical: true,
  tokenCounts: null,
  reasoning: null,
  modelTurns: null,
};
const checkpoint = process.argv[2];
if (checkpoint) {
  if (!/^run-[a-zA-Z0-9]+$/.test(checkpoint))
    throw Error("Supply a completed run ID");
  const dir = join(".codex-local", checkpoint);
  const result = JSON.parse(fs.readFileSync(join(dir, "result.json")));
  assert.equal(result.pending, 0);
  let raw = 0;
  for (const step of result.steps) {
    for (const key of ["stdout", "stderr"]) {
      const file = join(dir, step.id + "." + key);
      raw += fs.statSync(file).size;
      if (step[key]) step[key] = summarize(file, !step.ok);
    }
  }
  comparison.replay = {
    rawBytes: raw,
    summaryBytes: Buffer.byteLength(JSON.stringify(result) + "\n"),
    exitCodes: result.steps.map((x) => x.code),
    executionMs: result.steps.map((x) => x.ms),
  };
}
console.log(JSON.stringify(comparison));
