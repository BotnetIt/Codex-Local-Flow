import {fileURLToPath} from "node:url";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { run } from "./run.mjs";
import { lines, select, summarize } from "./output.mjs";

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "codex-run-"));
test.after(() => fs.rmSync(temp, { recursive: true, force: true }));
const js = (code) => [process.execPath, "-e", code];
const file = (r, key) => path.join(temp, r.run, key);

test("concurrent streams remain lossless; failed barrier blocks dependents", async () => {
  const data = "before\r\nwarning A\nwarning A\nwarning B\nerror E\ncontext\n";
  const r = await run(
    [
      [
        js(
          "process.stdout.write(" +
            JSON.stringify(data) +
            ");process.exitCode=7",
        ),
        js("console.error('notice')"),
      ],
      [js("console.log('blocked')")],
    ],
    temp,
  );
  assert.equal(r.pending, 1);
  assert.equal(r.steps.length, 2);
  assert.equal(r.steps[0].code, 7);
  assert.equal(r.steps[1].ok, true);
  assert.equal(fs.readFileSync(file(r, "1.stdout"), "utf8"), data);
  assert.deepEqual(
    r.steps[0].stdout.issues.map((x) => x.count),
    [2, 1, 1],
  );
  assert.deepEqual(r.steps[0].stdout.context.at(-1), [6, "context"]);
  assert.equal(r.steps[1].stderr.last.text, "notice");
  assert.equal(JSON.parse(fs.readFileSync(file(r, "result.json"))).ok, false);
});

test("unknown executable, malformed stages and silent errors fail closed", async () => {
  const r = await run(
    [[["nonexistent-airs-binary"], js("process.exit(3)")]],
    temp,
  );
  assert.equal(r.ok, false);
  assert.match(r.steps[0].spawnError, /ENOENT/);
  assert.equal(r.steps[1].code, 3);
  await assert.rejects(run([[[]]], temp));
});

test("no shell interpolation, no command caching, large binary capture", async () => {
  const literal = "a & echo unexpected | $PATH";
  const cmd = [...js("process.stdout.write(process.argv[1])"), literal];
  const r = await run(
    [[cmd], [js("process.stdout.write(Buffer.alloc(1200000,255))")]],
    temp,
  );
  assert.equal(fs.readFileSync(file(r, "1.stdout"), "utf8"), literal);
  assert.ok(
    fs.readFileSync(file(r, "2.stdout")).equals(Buffer.alloc(1200000, 255)),
  );
  assert.notEqual((await run([[cmd]], temp)).run, r.run);
});

test("same-size rewrite, restored timestamps, bad cache, context and deletion", () => {
  const f = path.join(temp, "source"),
    index = f + ".idx";
  fs.writeFileSync(f, "aa\nbb\ncc\n");
  const saved = fs.statSync(f);
  assert.equal(lines(f, index).hit, false);
  assert.equal(lines(f, index).hit, true);
  fs.writeFileSync(f, "a\nbbb\ncc\n");
  fs.utimesSync(f, saved.atime, saved.mtime);
  const fresh = lines(f, index);
  assert.equal(fresh.hit, false);
  assert.deepEqual(select(fresh, { find: "B", context: 1 }), [
    [1, "a"],
    [2, "bbb"],
    [3, "cc"],
  ]);
  fs.writeFileSync(index, "broken");
  assert.equal(lines(f, index).hit, false);
  fs.unlinkSync(f);
  assert.throws(() => lines(f, index), /ENOENT/);
});

test("CLI propagates exit, missing files, empty inputs and preserves argv", () => {
  const cli = (args, input) =>
    spawnSync(process.execPath, [fileURLToPath(new URL("./run.mjs",import.meta.url)), ...args], {
      cwd:temp,
      input,
      encoding: "utf8",
    });
  assert.equal(cli(["batch"], "[]").status, 1);
  assert.equal(cli(["scan", path.join(temp, "missing")]).status, 1);
  assert.equal(cli(["run", ...js("process.exit(2)")]).status, 1);
  const batch = cli(
    ["batch"],
    JSON.stringify([[js("console.log('one')"), js("console.log('two')")]]),
  );
  assert.equal(batch.status, 0);
  const report = JSON.parse(batch.stdout);
  const f = path.join(temp,".codex-local", report.run, "2.stdout");
  assert.equal(cli(["raw", f]).stdout, "two\n");
  assert.deepEqual(JSON.parse(cli(["read", f, "1", "1"]).stdout).rows, [
    [1, "two"],
  ]);
  assert.deepEqual(JSON.parse(cli(["find", f, "two"]).stdout).rows, [
    [1, "two"],
  ]);
  const query = cli(
    ["peek"],
    JSON.stringify([
      { file: f, find: "two" },
      { file: f, start: 1, end: 1 },
    ]),
  );
  assert.equal(JSON.parse(query.stdout).length, 2);
  assert.equal(cli(["find", f]).status, 1);
  assert.equal(summarize(f).lines, 1);
});
