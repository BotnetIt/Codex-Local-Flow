# Codex Local Flow

A Codex skill that batches local commands, summarizes build and test logs, and retrieves focused code excerpts while preserving full output for debugging.

When a test suite prints thousands of lines, Codex can start with the exit codes, check totals, warnings and failure context. If the cause is unclear, it can read the surrounding lines from the same run without repeating the test.

The runner uses Node.js built-ins. It needs no API key, extra model or npm install. The commands you run still need their usual dependencies and permissions.

## Install

You need **Node.js 22 or later** and Git. Review [the skill instructions](SKILL.md) and [scripts](scripts/) before running them.

To make the skill available across your projects, run this in PowerShell, Bash or Zsh:

```sh
git clone https://github.com/BotnetIt/Codex-Local-Flow.git ~/.codex/skills/codex-local-flow
```

For a single project, run this from the project root instead:

```sh
git clone https://github.com/BotnetIt/Codex-Local-Flow.git .agents/skills/codex-local-flow
```

Restart Codex, open your project and type `$codex-local-flow` to select the skill.

## Try it in Codex

Start with a read-only task:

> $codex-local-flow Show me the working tree status and diff summary together. Point out any files that need closer review.

For a larger task:

> $codex-local-flow Run the checks required by this project. Group independent checks together. If a test fails, show me the relevant error and surrounding lines before proposing a fix.

For an existing log:

> $codex-local-flow Find the first compiler error in build.log, show the surrounding lines and count repeated occurrences. Leave the build alone.

Codex can still use native tools. The skill never caches a test verdict, grants approval or changes the project's verification requirements.

## Use the runner directly

Run commands from the **target project root**. The examples below assume a user-wide installation. For a project installation, use `.agents/skills/codex-local-flow/scripts/run.mjs` as the runner path.

**PowerShell**

```powershell
$runner = "$HOME/.codex/skills/codex-local-flow/scripts/run.mjs"
node $runner run git status -sb
```

**Bash or Zsh**

```sh
runner="$HOME/.codex/skills/codex-local-flow/scripts/run.mjs"
node "$runner" run git status -sb
```

The remaining examples use PowerShell. In Bash or Zsh, replace `node $runner` with `node "$runner"`.

### Run independent checks together

```powershell
'[[["git","status","-sb"],["git","diff","--stat"]],[["git","diff","--check"]]]' | node $runner batch
```

This runs `git status` and `git diff --stat` concurrently. After both succeed, it runs `git diff --check`. Each command is an array of arguments. Each stage is an array of independent commands. A failed command lets its siblings finish and blocks later stages.

Keep commands that share ports, build directories or mutable fixtures in separate stages. A mandatory check that was blocked still needs to run. Only submit trusted, individually approved commands. The runner starts executables directly without shell expansion.

### Inspect the result

A successful run reports `ok: true` and `pending: 0`. Check that the expected steps ran. Each step includes its ID, exit code, signal and elapsed milliseconds. The runner exits with code 1 on failure. The child exit codes remain in the report.

For example, use the `run` value from your result in place of `run-ABC123`:

```powershell
$log = ".codex-local/run-ABC123/1.stderr"
node $runner scan $log
node $runner find $log "error" 3
node $runner read $log 40 65
node $runner raw $log
```

`find` searches for literal text with three lines of context here. `read` uses inclusive, one-based line numbers. `raw` streams the entire file. Check `1.stdout` too. Some tools report failures there.

The summary groups identical diagnostic lines and reports counts. It can miss unfamiliar messages or group lines with different causes. Inspect the full evidence whenever a result is ambiguous.

### Read several excerpts in one call

```powershell
'[{"file":"README.md","start":1,"end":5},{"file":"README.md","find":"Install","context":1}]' | node $runner peek
```

Only line offsets are cached. The runner checks the file contents on each read, so a same-size edit invalidates the index even if the timestamp is unchanged.

## Where the data goes

Each run creates a directory under `.codex-local/` in the current project. It contains `result.json` and numbered stdout and stderr files. The runner creates a local Git ignore rule for that directory. Logs are unencrypted and stay on disk until you remove them.

Keep secrets and sensitive records out of captured output. Use native tools for interactive work, very large streams, or commands that need separate approval. The runner inherits your environment and permissions.

## Test and benchmark

From the skill checkout:

```sh
node --test scripts/runner.test.mjs
node scripts/bench.mjs
```

The benchmark compares three sequential commands with one parallel batch, including an intentional failure. It checks exit codes and compares both saved streams byte for byte. It reports elapsed time, output bytes and command calls. Actual token savings depend on how much context you retrieve.

## License

[Apache License 2.0](LICENSE)
