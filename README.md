# Codex-Local-Flow
A Codex skill that batches local commands, summarizes build and test logs, and retrieves focused code excerpts while preserving full output for debugging.

Requires Node.js 22 or later. No additional dependencies.

## Install

    git clone https://github.com/BotnetIt/Codex-Local-Flow.git ~/.codex/skills/codex-local-flow

Clone this repository into ~/.codex/skills/codex-local-flow or copy it into .agents/skills/codex-local-flow in a project. Restart Codex and invoke $codex-local-flow with a task such as "Run the existing project checks and diagnose any failures." Review the scripts before installation.

## Try it from this checkout

    node --test scripts/runner.test.mjs
    node scripts/bench.mjs
    node scripts/run.mjs run git status -sb
    node scripts/run.mjs find SKILL.md pending 1

The benchmark includes a deliberate failure to check exit codes and compares raw streams byte for byte. Its timing and UTF-8 byte counts are local measurements. No token metering is required.

See [SKILL.md](SKILL.md) for batch examples. All commands run in the calling directory with inherited permissions and environment. Use the project root as the working directory. No project-specific build or test assumptions. Exit code 1 means a failed step or runner error. Numeric step IDs follow input order. The working directory receives a private .codex-local folder with ignored logs, per-stage result.json and indexes. Retain the raw streams for follow-up. Delete only your own finished runs when no longer needed. Logs are unencrypted. Use ordinary tools for sensitive data, streaming large files, interactive work, and commands requiring separate approval. Read both streams for complete diagnostics. Never run untrusted batch input.
