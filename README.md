# Farm2Fork Integration Test Suite

This repository contains the Phase 2 terminal-first integration harness plus a Phase 3 browser dashboard for the Farm2Fork environment.

Phase 2 focuses on exercising the live systems as a coordinated workflow harness rather than as isolated endpoint tests.

Phase 3 adds a lightweight browser entry point so a reviewer can launch runs, reset the dashboard, and inspect recent results without using the terminal directly.

The professor-approved primary workflow is `AgNet -> CIS`. ODS stays separate unless you run the bonus workflows.

## Phase 3 Review

If you are reviewing Phase 3 locally, use this branch and launch path:

1. `git checkout phase3-review`
2. `npm install`
3. `npm run phase3:ui`
4. Open `http://127.0.0.1:5050`

What Phase 3 shows:

- a workflow selector
- a case-count control
- dry-run and live mode selection
- a launch button
- a dashboard reset button
- a recent reports table
- a live output panel

The browser UI is a thin wrapper around the existing Phase 2 CLI runner. It does not replace the test engine.

For a short reviewer-oriented walkthrough, see [docs/phase3_review_guide.md](docs/phase3_review_guide.md) and [docs/phase3_status_report.md](docs/phase3_status_report.md).

## Architecture

The suite is split into a small set of responsibilities:

1. `src/index.js` parses CLI flags, selects a workflow, and starts the run.
2. `src/services/` contains one API wrapper per external system.
3. `src/workflows/` contains the orchestration logic for each integration path.
4. `src/tests/` generates 100+ cases and executes them through the runner.
5. `src/database/` persists runs, test cases, and step-level response data in SQLite.
6. `src/utils/` handles logging, response evaluation, and summary reporting.

The design stays modular so you can explain each layer to a professor without describing a large framework.

## Execution Flow

1. The CLI loads runtime configuration and picks a workflow.
2. The runner creates a SQLite test run record.
3. Each workflow performs preflight checks such as health checks and inventory lookups.
4. The runner generates the requested number of cases.
5. Each case executes a realistic sequence of API calls and captures every response.
6. Step results, case results, and the final run summary are written to SQLite.
7. JSON and Markdown summary files are written to `reports/`, and detailed logs go to `logs/`.

Dry-run mode is the default so the suite can be demonstrated from the terminal even when live credentials are unavailable. Use `--live` when you want to hit the hosted systems.

## Project Structure

```text
src/
  config/        Runtime settings and workflow catalog
  database/      SQLite schema and persistence layer
  services/      AgNet, CIS, and ODS API clients
  tests/         Case generation and test runner
  utils/         Logging, response evaluation, and reporting helpers
  workflows/     Workflow orchestration for each integration path
docs/            Supporting documentation
logs/            Per-run console logs
reports/         Per-run JSON and Markdown summaries
```

## Workflows

### Primary Workflow: AgNet <-> CIS

This is the required workflow for the project.

Typical flow:

1. AgNet accepts or rejects a supplier order.
2. CIS creates the related vendor reservation.
3. CIS pooled inventory is queried to confirm downstream state.
4. Each response is captured, classified, logged, and persisted.

This workflow runs 100+ times automatically in the default `agnet-cis` run.

### Bonus Workflow: CIS <-> ODS

This workflow demonstrates a separate downstream integration path.

Typical flow:

1. CIS creates a warehouse reservation.
2. ODS creates a delivery order.
3. Invalid destination or missing order data is handled as an expected rejection case.

### Bonus Workflow: Full Network

This workflow simulates a day in the life of the enterprise network.

Morning:

1. AgNet submits inventory movement.
2. CIS receives the handoff.

Afternoon:

1. CIS processes warehouse-side reservation work.

Evening:

1. ODS creates a delivery order.

## SQLite Persistence

The database stores:

1. `test_runs` for each execution
2. `test_cases` for each case instance
3. `test_steps` for every API call and assertion

That gives you drill-down evidence for professor review and later Phase 3 UI work.

## Run Commands

```powershell
npm run phase2:list
npm run phase2:verify-live
npm run phase2:agnet-cis
npm run phase2:cis-ods
npm run phase2:full-network
```

The workflow scripts above pass `--dry-run` explicitly so they stay safe even if a local `.env` overrides `PHASE2_DRY_RUN`. To run live against the hosted systems, pass `--live`:

```powershell
node src/index.js agnet-cis --cases=120 --live
```

## Configuration

Environment variables supported by the CLI:

- `AGNET_BASE_URL`
- `CIS_BASE_URL`
- `ODS_BASE_URL`
- `AGNET_API_KEY`
- `CIS_API_KEY`
- `ODS_API_KEY`
- `REQUEST_TIMEOUT_MS`
- `TEST_CASE_DELAY_MS`

If no live mode flag is given, the raw CLI defaults to synthetic responses unless `PHASE2_DRY_RUN` is overridden in the shell or local `.env` file.

`TEST_CASE_DELAY_MS` can be set to slow down live runs when the hosted systems are behaving inconsistently.

You can also create a local `.env` file from `.env.example` and place the Section 1 keys there. The Node runner will load it automatically.

## Output

After each run you get:

- a SQLite database file with full run history
- a log file in `logs/`
- a JSON summary in `reports/`
- a Markdown summary in `reports/`

## Why This Structure Works

The project looks like a real enterprise test harness because it separates:

- transport concerns in the service layer
- business workflow decisions in the workflow layer
- case generation in the test layer
- result persistence in SQLite
- human-readable reporting in the utility layer

That separation keeps AgNet central, keeps ODS independent, and still allows a full-network bonus run when needed.

The project also includes a lightweight Phase 3 browser dashboard launched with `npm run phase3:ui`, which gives the TA a simple browser entry point for launching runs and viewing recent results at `http://127.0.0.1:5050`.

## Documentation

- [Phase 2 Architecture](docs/phase2_architecture.md)
- [Phase 2 AI Prompt Log](docs/phase2_ai_prompts.md)
- [Phase 2 Rubric Checklist](docs/phase2_checklist.md)
- [Phase 2 Demo Runbook](docs/phase2_demo_runbook.md)
- [Phase 2 Professor Review Package](docs/phase2_professor_review_package.md)
- [Phase 2 Final Status Report](docs/phase2_final_status_report.md)
- [Phase 3 Review Guide](docs/phase3_review_guide.md)
- [Phase 3 Status Report](docs/phase3_status_report.md)
- [Phase 1 Investigation](docs/investigation.md)
- [Phase 1 AI Prompt Log](docs/ai_prompts.md)
