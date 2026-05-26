# Phase 2 Architecture

## Purpose

Phase 2 turns the Farm2Fork repository into a terminal-based enterprise integration test suite. The goal is not to replace AgNet, CIS, or ODS. The goal is to coordinate them, capture their responses, and persist the evidence in SQLite.

## Design Goals

1. Run 100+ automated integration/system test cases.
2. Keep AgNet -> CIS as the primary required workflow.
3. Keep CIS -> ODS separate as a bonus workflow.
4. Support a full-network day-in-the-life workflow as a second bonus path.
5. Store every run, case, and step in SQLite.
6. Keep the code modular and easy to explain.
7. Make the suite runnable from the terminal for professor review.

## Architecture Summary

```text
CLI Entry Point
  -> runtime config
  -> workflow selection
  -> SQLite database
  -> workflow orchestration
  -> API service layer
  -> response evaluation
  -> logging and reporting
```

### Layer Responsibilities

#### CLI Layer

`src/index.js` parses command-line arguments, selects a workflow, and starts a run.

#### Workflow Layer

`src/workflows/` contains the business coordination logic for:

- AgNet -> CIS
- CIS -> ODS
- full network

This layer decides what happens next based on the response from each external system.

#### Service Layer

`src/services/` wraps each external API in a small reusable client.

Each service:

- sends requests
- captures responses
- handles dry-run mode
- keeps system-specific logic isolated

#### Test Layer

`src/tests/` generates cases and executes the workflow runner.

The runner records:

- case status
- step status
- response body
- response time
- timestamps

#### Database Layer

`src/database/` creates the SQLite tables and stores all execution history.

Tables:

- `test_runs`
- `test_cases`
- `test_steps`

#### Utility Layer

`src/utils/` provides:

- logging
- JSON helpers
- pass/fail evaluation
- summary report generation

## Execution Flow

1. The CLI loads runtime settings.
2. The workflow definition is selected.
3. SQLite opens and creates tables if needed.
4. Preflight checks run against AgNet, CIS, and ODS as needed.
5. The runner generates 100+ cases when the workflow uses the default Phase 2 settings.
6. Each case sends requests and captures responses.
7. The workflow decides whether to continue, fail, or skip downstream steps.
8. Results are written to SQLite and summarized to `logs/` and `reports/`.

## Workflow Diagram

```text
AgNet -> CIS
  |
  | 1. Submit supplier/inventory request
  | 2. Capture response
  | 3. Validate acceptance or rejection
  v
CIS -> ODS
  |
  | 1. Create warehouse reservation
  | 2. Capture response
  | 3. Continue only if upstream succeeded
  v
Full Network
  |
  | Morning: AgNet
  | Afternoon: CIS
  | Evening: ODS
  v
SQLite + Logs + Summary Reports
```

## Why This Is Systems Testing

This is not just request/response checking.

The suite:

- coordinates multiple systems
- reacts to prior outcomes
- blocks downstream work when upstream validation fails
- records execution evidence for review later

That makes it an integration/system test harness instead of a simple API script collection.

## Notes For Phase 3

The Phase 3 UI can sit on top of this engine later without changing the workflow logic. The database and report files already provide the data source for a dashboard or admin screen.
