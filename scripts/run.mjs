import { pipeline } from "node:stream/promises";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { lines, select, summarize } from "./output.mjs";

const root = process.cwd();
const home = path.join(root, ".codex-local");
function privateWorkspace() {
  if (
    fs.existsSync(home) &&
    (fs.lstatSync(home).isSymbolicLink() || !fs.statSync(home).isDirectory())
  )
    throw Error("Use a private local directory for run output");
  fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  const ignore = join(home, ".gitignore");
  if (!fs.existsSync(ignore))
    fs.writeFileSync(ignore, "*\n", { flag: "wx", mode: 0o600 });
  if (
    fs.lstatSync(ignore).isSymbolicLink() ||
    fs.readFileSync(ignore, "utf8").trim() !== "*"
  )
    throw Error("Check .codex-local/.gitignore before using the runner");
  return home;
}
const { join } = path;
const emit = (value) => console.log(JSON.stringify(value));

function execute(argv, dir, id) {
  const start = performance.now();
  const files = ["stdout", "stderr"].map((k) => join(dir, id + "." + k));
  const handles = files.map((file) => fs.openSync(file, "wx", 0o600));
  return new Promise((resolve) => {
    let child;
    const finish = (code, signal, error) => {
      handles.forEach((fd) => fs.closeSync(fd));
      const ok = code === 0 && !signal && !error;
      const result = {
        id,
        ok,
        code,
        signal,
        ms: Math.round(performance.now() - start),
      };
      if (error) result.spawnError = error.message;
      try {
        for (const [i, key] of ["stdout", "stderr"].entries()) {
          result[key] = summarize(files[i], !ok);
          if (!result[key].bytes) delete result[key];
        }
      } catch (e) {
        result.ok = false;
        result.summaryError = e.message;
      }
      resolve(result);
    };
    try {
      child = spawn(argv[0], argv.slice(1), {
        cwd: root,
        stdio: ["ignore", ...handles],
        shell: false,
      });
    } catch (e) {
      finish(null, null, e);
      return;
    }
    let error;
    child.once("error", (e) => {
      error = e;
    });
    child.once("close", (code, signal) => finish(code, signal, error));
  });
}

// Stages are ordered barriers. Each stage contains independent argv vectors.
export async function run(stages, base = privateWorkspace()) {
  if (
    !Array.isArray(stages) ||
    !stages.length ||
    stages.some(
      (stage) =>
        !Array.isArray(stage) ||
        !stage.length ||
        stage.some(
          (a) =>
            !Array.isArray(a) ||
            !a[0] ||
            a.some((x) => typeof x !== "string" || x.includes("\0")),
        ),
    )
  )
    throw Error("Expected stages of nonempty argv arrays");
  fs.mkdirSync(base, { recursive: true, mode: 0o700 });
  const dir = fs.mkdtempSync(join(base, "run-"));
  const report = {
    run: path.basename(dir),
    ok: true,
    steps: [],
    pending: stages.length,
  };
  for (const stage of stages) {
    const results = await Promise.all(
      stage.map((argv, i) => execute(argv, dir, report.steps.length + i + 1)),
    );
    report.steps.push(...results);
    report.pending--;
    report.ok = results.every((r) => r.ok);
    fs.writeFileSync(join(dir, "result.json"), JSON.stringify(report), {
      mode: 0o600,
    });
    if (!report.ok) break;
  }
  return report;
}

function inspect(args) {
  const [name, start, end, find, context] = args;
  const file = path.resolve(root, name);
  const key = createHash("sha256").update(file).digest("hex");
  const src = lines(file, path.join(privateWorkspace(), "index", key));
  return {
    name,
    lines: src.count,
    cached: src.hit,
    rows: select(src, {
      start: Number(start || 1),
      end: Number(end || src.count),
      find,
      context: Number(context || 0),
    }),
  };
}

async function main([op, ...args]) {
  switch (op) {
    case "peek": {
      const queries = JSON.parse(
        fs.readFileSync(0, "utf8").replace(/^\uFEFF/, ""),
      );
      if (!Array.isArray(queries) || !queries.length)
        throw Error("Expected an array of read queries");
      return queries.map((q) =>
        inspect([q.file, q.start, q.end, q.find, q.context]),
      );
    }
    case "read":
      return inspect(args);
    case "find":
      if (!args[1]) throw Error("Supply literal search text");
      return inspect([args[0], 1, undefined, args[1], args[2]]);
    case "scan":
      return summarize(args[0]);
    case "raw":
      await pipeline(fs.createReadStream(args[0]), process.stdout);
      return process.stdout;
    case "run":
      return run([[args]]);
    case "batch":
      return run(JSON.parse(fs.readFileSync(0, "utf8").replace(/^\uFEFF/, "")));

    default:
      throw Error(
        "Use run EXE ... | batch (JSON stdin) | peek (JSON stdin) | read FILE [FIRST LAST] | find FILE TEXT [CONTEXT] | raw FILE | scan FILE",
      );
  }
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const result = await main(process.argv.slice(2));
    if (result !== process.stdout) emit(result);
    if (result.ok === false) process.exitCode = 1;
  } catch (e) {
    emit({ ok: false, error: e.message });
    process.exitCode = 1;
  }
}
