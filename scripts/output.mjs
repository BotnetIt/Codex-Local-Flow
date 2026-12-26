import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// Only line offsets are memoized. Hash and project the very same bytes.
export function lines(file, cache) {
  const bytes = fs.readFileSync(file);
  const hash = cache && createHash("sha256").update(bytes).digest("hex");
  let offsets = [0],
    hit = false;
  if (cache) {
    try {
      const saved = JSON.parse(fs.readFileSync(cache, "utf8"));
      if (
        saved.key === "lines-v1:" + hash &&
        saved.digest === digest(saved.offsets)
      ) {
        offsets = saved.offsets;
        hit = true;
      }
    } catch {
      /* Missing or interrupted index: regenerate below. */
    }
  }
  if (!hit) {
    for (let i = 0; i < bytes.length; i++) {
      if (bytes[i] === 10 && i + 1 < bytes.length) offsets.push(i + 1);
    }
    if (cache) {
      try {
        fs.mkdirSync(path.dirname(cache), { recursive: true, mode: 0o700 });
        const tmp = cache + "." + process.pid;
        fs.writeFileSync(
          tmp,
          JSON.stringify({
            key: "lines-v1:" + hash,
            offsets,
            digest: digest(offsets),
          }),
          { mode: 0o600, flag: "wx" },
        );
        fs.renameSync(tmp, cache);
      } catch {
        /* Read-only workspaces can still inspect files. */
      }
    }
  }
  return {
    hit,
    hash,
    count: bytes.length ? offsets.length : 0,
    get(i) {
      return bytes
        .toString("utf8", offsets[i], offsets[i + 1] ?? bytes.length)
        .replace(/\r?\n$/, "");
    },
  };
}

function digest(values) {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}

const issue =
  /\b(?:errors?\w*|warn(?:ing)?s?|fail(?:ure|ed|ing|s)?|fatal|exception|panic|deprecated|denied|timeout|skipped|unexpected|not ok|todo|TS\d{4,}|ERR_\w+)\b|[✗×⚠]|^\s*x\s+\d+/i;
const evidence =
  /^(?:# )?(?:tests|pass|fail|cancelled|skipped|todo)\s+\d+$|^\d+ (?:passed|failed|skipped)\b|compiled successfully|typeScript completed/i;

export function summarize(file, failed = false) {
  const src = lines(file);
  const groups = new Map();
  let last;
  const checks = new Set();
  for (let i = 0; i < src.count; i++) {
    const raw = src.get(i);
    const line = raw.replace(/\x1b\[[0-9;]*m/g, "").trim();
    if (!line) continue;
    last = i;
    if (evidence.test(line)) checks.add(line);
    if (!issue.test(line) && !/^\s*at\s+/.test(raw)) continue;
    const item = groups.get(raw) || { line: i + 1, text: raw, count: 0 };
    item.count++;
    groups.set(raw, item);
  }
  const result = {
    bytes: fs.statSync(file).size,
    lines: src.count,
    issues: [...groups.values()],
  };
  if (checks.size) result.checks = [...checks];
  if (last !== undefined) {
    result.last = { line: last + 1, text: src.get(last) };
    if (failed) {
      const focus = result.issues.length ? result.issues.at(-1).line - 1 : last;
      result.context = select(src, {
        start: Math.max(1, focus - 2),
        end: focus + 4,
      });
    }
  }
  return result;
}

export function select(src, { start = 1, end = src.count, find, context = 0 }) {
  const rows = [];
  if (
    ![start, end, context].every(Number.isSafeInteger) ||
    start < 1 ||
    end < 0 ||
    context < 0
  )
    throw Error("Invalid line range or context");
  let previous = 0;
  for (let n = start; n <= Math.min(end, src.count); n++) {
    if (
      find !== undefined &&
      !src
        .get(n - 1)
        .toLowerCase()
        .includes(find.toLowerCase())
    )
      continue;
    const through = Math.min(end, src.count, n + context);
    for (let j = Math.max(start, n - context, previous + 1); j <= through; j++)
      rows.push([j, src.get(j - 1)]);
    previous = through;
  }
  return rows;
}
