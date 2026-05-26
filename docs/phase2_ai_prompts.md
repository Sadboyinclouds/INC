# Phase 2 AI Prompt Log

This file records the prompts used to design and implement the Phase 2 automated integration/system test suite. The generated code was reviewed manually and adjusted to match the Farm2Fork workflow and the professor requirements.

## Prompt 1

**Purpose:** design the overall Phase 2 architecture.

**Prompt used:**

```text
Design a terminal-based enterprise integration/system testing suite for AgNet, CIS, and ODS. The required workflow is AgNet <-> CIS. Bonus workflows may include CIS <-> ODS and a full-network day-in-the-life flow. Use Node.js, SQLite, modular services, logging, summaries, and a clean CLI entrypoint.
```

**Files influenced:**

- `src/index.js`
- `src/workflows/`
- `src/database/`
- `src/utils/`

**Manual adjustments after AI output:**

- kept AgNet as the required primary workflow
- separated ODS into bonus workflows instead of coupling it into every run
- kept the design CLI-first for professor review

## Prompt 2

**Purpose:** build the SQLite persistence layer.

**Prompt used:**

```text
Create a SQLite schema and database wrapper for an automated integration test suite. Store runs, cases, steps, timestamps, response data, and execution times. Make the code simple and easy to explain.
```

**Files influenced:**

- `src/database/schema.js`
- `src/database/database.js`

**Manual adjustments after AI output:**

- added indexes for run and case lookup
- added run-level summary fields
- added a busy timeout for better reliability

## Prompt 3

**Purpose:** implement the AgNet, CIS, and ODS API service layer.

**Prompt used:**

```text
Generate modular Node.js service wrappers for AgNet, CIS, and ODS. Each wrapper should support dry-run mode, live HTTP requests, response capture, and simple validation-friendly behavior.
```

**Files influenced:**

- `src/services/baseApiService.js`
- `src/services/agnetService.js`
- `src/services/cisService.js`
- `src/services/odsService.js`

**Manual adjustments after AI output:**

- kept API-specific behavior isolated per service
- added dry-run synthetic responses for classroom demonstration
- added CIS health checks to support the workflow runner

## Prompt 4

**Purpose:** build the workflow orchestration layer.

**Prompt used:**

```text
Implement workflow orchestration for three scenarios: AgNet -> CIS, CIS -> ODS, and a full-network day-in-the-life flow. The runner should capture responses, react to failures, skip downstream steps when needed, and persist results.
```

**Files influenced:**

- `src/workflows/agnetCisWorkflow.js`
- `src/workflows/cisOdsWorkflow.js`
- `src/workflows/fullNetworkWorkflow.js`
- `src/workflows/payloadBuilders.js`
- `src/workflows/workflowFactory.js`

**Manual adjustments after AI output:**

- enforced the professor-approved workflow separation
- added scenario-based pass/fail and skip handling
- kept the full-network path realistic but still easy to explain

## Prompt 5

**Purpose:** add logging, summary reporting, and CLI execution.

**Prompt used:**

```text
Create a Node.js CLI test runner for a Phase 2 enterprise integration harness. It should parse workflow names and flags, run 100+ cases, log execution details, and generate JSON plus Markdown summary reports.
```

**Files influenced:**

- `src/index.js`
- `src/tests/testRunner.js`
- `src/utils/logger.js`
- `src/utils/summaryReporter.js`

**Manual adjustments after AI output:**

- made dry-run the default for safe demonstration
- added Markdown summaries for professor-friendly review
- added clear terminal output for quick validation

## Prompt 6

**Purpose:** document the Phase 2 implementation for the repository.

**Prompt used:**

```text
Write a concise Phase 2 architecture document and workflow diagram for a Farm2Fork automated integration test suite. Explain the CLI, service layer, workflow layer, SQLite storage, and the reason this counts as systems testing.
```

**Files influenced:**

- `docs/phase2_architecture.md`

**Manual adjustments after AI output:**

- aligned the document with the actual repo structure
- kept the explanation short enough for grading but specific enough to show understanding
