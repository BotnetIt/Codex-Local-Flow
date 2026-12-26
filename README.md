# Codex Local Flow

**Think intelligently. Execute locally. Consume less.**

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![Codex](https://img.shields.io/badge/Codex-Skill-24292f)
![Execution](https://img.shields.io/badge/Execution-Local-success)

A lightweight Codex skill designed to reduce unnecessary context consumption by delegating routine operations to local tooling. Batch commands, summarize diagnostics, and retrieve focused code excerpts while retaining complete access to original results.

> Less noise for the model. Full information when it matters.

## Why Codex Local Flow?

AI coding agents spend context on more than writing code. Builds, tests, repeated searches, verbose terminal output and diagnostic logs all contribute to the information the model processes.

Your computer can handle much of this deterministic work without requiring the model to interpret every intermediate result.

Codex Local Flow changes how information reaches Codex, not what Codex is allowed to do. It is designed to preserve reasoning, verification and debugging capabilities while reducing unnecessary overhead.

## How it works

Codex already runs commands through the local system. Local Flow reduces the number of intermediate model interactions and the volume of command output the model needs to read.

### Before vs. after

```mermaid
flowchart LR
    subgraph Before["Conventional workflow"]
        direction TB
        A1["Codex reasons"] --> A2["Codex generates command"]
        A2 --> A3["System executes"]
        A3 --> A4["Codex reads raw output"]
        A4 --> A5["Codex reasons again"]
        A5 -. Next command .-> A2
    end
    subgraph After["With Codex Local Flow"]
        direction TB
        B1["Codex plans and delegates"] --> B2
        subgraph Engine["Local execution engine"]
            direction TB
            B2["Run commands"] --> B3["Parse logs"]
            B3 --> B4["Extract and deduplicate diagnostics"]
            B4 --> B5["Generate concise report"]
            B3 -.-> B6["Retain full logs"]
        end
        B5 --> B7["Codex reads report and reasons"]
        B6 -. On demand .-> B7
    end
    classDef ai fill:#fff1d6,stroke:#d97706,color:#78350f
    classDef local fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef storage fill:#e2e8f0,stroke:#64748b,color:#334155
    class A1,A2,A4,A5,B1,B7 ai
    class A3,B2,B3,B4,B5 local
    class B6 storage
```

**Legend:** 🟠 AI processing · 🟢 Local processing · ⚪ Retained information

### What changes during bug fixing?

```mermaid
flowchart LR
    subgraph Current["Without Local Flow"]
        direction TB
        C1["Codex modifies code"] --> C2["Codex requests build"]
        C2 --> C3["Computer builds"]
        C3 --> C4["Codex reads build output"]
        C4 --> C5["Codex requests tests"]
        C5 --> C6["Computer runs tests"]
        C6 --> C7["Codex reads test output"]
        C7 --> C8["Codex searches diagnostics"]
        C8 --> C9["Codex decides what to fix"]
    end
    subgraph Optimized["With Local Flow"]
        direction TB
        D1["Codex modifies code"] --> D2["Codex requests applicable verification"]
        D2 --> D3
        subgraph Computer["Computer handles routine work"]
            direction TB
            D3["Build and run applicable tests"] --> D4["Extract relevant diagnostics"]
            D4 --> D5["Save raw logs and prepare report"]
        end
        D5 --> D6["Codex reviews and decides what to fix"]
        D6 -. More detail if needed .-> D5
    end
    classDef ai fill:#fff1d6,stroke:#d97706,color:#78350f
    classDef local fill:#dcfce7,stroke:#16a34a,color:#14532d
    class C1,C2,C4,C5,C7,C8,C9,D1,D2,D6 ai
    class C3,C6,D3,D4,D5 local
```

These are illustrative workflows, not measured model interaction counts. Dependent commands remain ordered; independent commands can run together. Unexpected results still require Codex's judgment.

## Features

| Feature | Benefit |
| --- | --- |
| Command batching | Group independent operations and respect dependencies |
| Structured diagnostics | Surface errors, line numbers and repeat counts |
| Raw log preservation | Inspect complete stdout and stderr when needed |
| Focused code retrieval | Read relevant excerpts instead of unnecessary surrounding text |
| File index caching | Avoid redundant indexing without caching build or test results |
| Native tool fallback | Continue using ordinary Codex tools whenever appropriate |
| Local processing | No additional LLM or paid API dependency |

## Installation

### Prerequisites

- Codex with skill support
- Node.js 22 or later
- Git

Clone the skill into your personal Codex skills directory. Run the following in PowerShell, Bash or Zsh:

```bash
git clone https://github.com/BotnetIt/Codex-Local-Flow.git ~/.codex/skills/codex-local-flow
```

Restart Codex and open your project.

## Usage

Invoke the skill explicitly in a Codex prompt:

```text
$codex-local-flow Run this project's required checks. Run independent
checks together, summarize the results and show the surrounding
lines for any failures.
```

You can also use it as part of a normal development task:

```text
$codex-local-flow Fix the failing tests, run the required validation
checks, and inspect full diagnostics whenever necessary.
```

For recurring use in a repository, add guidance to its `AGENTS.md`:

```markdown
Use the codex-local-flow skill where it reduces unnecessary command
output or repeated deterministic operations. Preserve required checks,
inspect complete diagnostics when needed, and use native tools whenever
more appropriate.
```

Explicit invocation is the most direct way to request the skill. Automatic selection depends on Codex and the task context.

## Use cases

| Scenario | How Local Flow helps |
| --- | --- |
| Feature development | Group applicable build, lint and test checks |
| Debugging | Surface actionable failures and retrieve surrounding context |
| Large test suites | Summarize results while retaining complete logs |
| Code exploration | Retrieve targeted file excerpts |
| Refactoring | Run fresh validation after changes |
| Repetitive engineering workflows | Reduce unnecessary intermediate output and command interactions |

## A real-world example

During development of an existing full-stack application, our workflow involved repeated builds, backend validation, browser tests, source searches and diagnostic inspection.

The application required the same verification standards regardless of how the commands were executed. We introduced Local Flow to group suitable operations and provide concise results to Codex while retaining original logs.

```mermaid
flowchart LR
    A[Application change] --> B[Required validation]
    B --> C[Build]
    B --> D[Backend checks]
    B --> E[Browser checks]
    C --> F[Consolidated report]
    D --> F
    E --> F
    F --> G[Codex reviews and continues]
```

This is a conceptual overview; actual execution order follows the project's dependencies.

### Example diagnostic report

The following is illustrative, not literal runner output or application data:

```text
Validation summary
------------------
Build:       PASSED
Backend:     PASSED
Browser:     FAILED

Diagnostic:  Expected UI state was not reached
Location:    tests/example.spec.ts
Full logs:   Available locally

Next step: Inspect the failing test and relevant source context.
```

Rather than processing every line of successful output, Codex can focus on the failure and retrieve additional evidence as needed.

### Results achieved

The initial benchmarks compared raw command output with the structured summary. The application and its internal data are intentionally anonymized. Figures are normalized to the original output size (100%).

```mermaid
xychart-beta
    title "Returned command output (lower is better)"
    x-axis ["Real: Raw", "Real: Summary", "Synthetic: Raw", "Synthetic: Summary"]
    y-axis "Relative output size (%)" 0 --> 100
    bar [100, 30, 100, 4]
```

| Benchmark | Original output | Local Flow summary | Reduction |
| --- | ---: | ---: | ---: |
| Real application build and browser checkpoint | 100% | 30% | **70%** |
| Synthetic command batch | 100% | 4% | **96%** |

Percentages are rounded. The complete raw output remained available locally.

### Execution speed

The synthetic benchmark also compared sequential command execution with batched execution.

```mermaid
xychart-beta
    title "Synthetic command execution time (lower is better)"
    x-axis ["Sequential", "Batched"]
    y-axis "Relative elapsed time (%)" 0 --> 100
    bar [100, 41]
```

**2.44× faster** in this synthetic benchmark (approximately 59% less elapsed time). This is not a measured speedup for complete Codex tasks.

### Verification

| Validation | Reported result |
| --- | --- |
| Runner test groups | ✅ Passed |
| Backend checks | ✅ Passed |
| Production build | ✅ Passed |
| Isolated browser scenarios | ✅ Passed |
| Local container rebuild and sign-in screen | ✅ Verified |
| Synthetic raw output and exit-code comparison | ✅ Matched |

These are developer-reported initial results, not independently reproduced benchmarks or a guarantee of equivalent behavior on every project.

**What remains unmeasured:** overall input, output and reasoning tokens, and the number of model interaction turns.

## What is actually saved?

```mermaid
flowchart LR
    A[Raw command output] --> B[Local processing]
    B --> C[Concise initial context]
    B --> D[Complete retained logs]
    D -. On demand .-> C
```

The intended savings come from reducing unnecessary information entering the model and consolidating suitable local operations.

**Output reduction is not equivalent to token reduction.** Actual model token savings depend on the task, context, tool usage and model behavior. End-to-end token savings have not yet been measured. No fixed percentage of savings is guaranteed.

## Correctness and safety

- Commands execute fresh; build and test results are not cached.
- Dependent work stops when prerequisite commands fail.
- Full stdout and stderr remain available for inspection.
- Codex can expand diagnostics or bypass the runner when necessary.
- Required tests, approvals and security boundaries should remain unchanged.
- Captured logs are stored locally in `.codex-local/` and are not encrypted. Avoid capturing secrets and keep logs out of version control.

The goal is to eliminate unnecessary processing, not necessary reasoning or verification.

## Documentation and development

- [Skill instructions and runner commands](SKILL.md)
- [Scripts, tests and benchmarks](scripts/)
- [Report an issue or suggest an improvement](https://github.com/BotnetIt/Codex-Local-Flow/issues)

Contributions are welcome, especially reproducible benchmarks, compatibility improvements, diagnostic handling and tests across different development environments.

When reporting performance, distinguish output bytes, model tokens, execution time and task correctness.

## License

Released under the [Apache License 2.0](LICENSE).

This is an independent community project and is not an official OpenAI product.

---

**Codex Local Flow — Think intelligently. Execute locally. Consume less.**
