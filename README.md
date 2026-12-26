# Codex Local Flow

Give Codex the highlights of a build or test run first. It can open the full logs whenever it needs more context.

## A real example from our clinic ERP

The production build, 16 backend checks and 13 browser tests passed. We replayed the same logs through the summarizer to compare how much text Codex would receive.

```text
Full logs   ====================  7,578 bytes
Summary     ======                2,295 bytes
```

**70% less output to read.** Both original streams stayed on disk. This measures output bytes, not model tokens.

## Install

With Node.js 22+ and Git installed, run this once in PowerShell, Bash or Zsh:

```sh
git clone https://github.com/BotnetIt/Codex-Local-Flow.git ~/.codex/skills/codex-local-flow
```

Restart Codex, open your project and try this prompt:

> $codex-local-flow Run this project's required checks. Run independent checks together, summarize the results and show the surrounding lines for any failures.

## How it works

**Run checks -> Review the summary -> Open exact lines when needed**

Commands run fresh. Only file line indexes are cached. Full logs stay in `.codex-local/` in your project until you remove them. They are unencrypted, so keep sensitive data out of captured output.

[Runner commands](SKILL.md) / [Tests](scripts/runner.test.mjs) / [Benchmark](scripts/bench.mjs) / [Apache 2.0](LICENSE)
