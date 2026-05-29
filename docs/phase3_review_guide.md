# Phase 3 Review Guide

## What Phase 3 Is

Phase 3 adds a browser-based admin dashboard on top of the existing Phase 2 test engine.

The goal is not to replace the CLI. The goal is to give a reviewer or TA a simple browser entry point for:

- launching a workflow run
- switching between dry-run and live mode
- adjusting the case count
- resetting the dashboard display
- reviewing the latest run summaries and output

## What To Run

Use the `phase3-review` branch.

```powershell
git checkout phase3-review
npm install
npm run phase3:ui
```

Then open:

```text
http://127.0.0.1:5050
```

## What The UI Does

The dashboard exposes the existing Phase 2 runner through a browser page.

It provides:

- a workflow selector
- a case-count control
- dry-run and live mode selection
- a launch button that starts the CLI runner in the background
- a reset button that clears the local dashboard state
- a recent reports table backed by `reports/*.json`
- a live output panel that shows the most recent run log lines

## What The UI Does Not Do

- It does not reimplement the Phase 2 workflows.
- It does not require a separate backend service.
- It does not delete evidence files when the dashboard is reset.
- It does not depend on DigitalOcean or another hosted environment for local review.

## Files Of Interest

- [README.md](../README.md)
- [src/web/server.js](../src/web/server.js)
- [package.json](../package.json)
- [scripts/start_phase3_ui.ps1](../scripts/start_phase3_ui.ps1)
- [docs/phase3_status_report.md](phase3_status_report.md)

## Suggested Review Flow

1. Start the UI with `npm run phase3:ui`.
2. Confirm the page opens at `http://127.0.0.1:5050`.
3. Launch a dry-run `AgNet <-> CIS` run.
4. Watch the output panel update while the run is active.
5. Confirm the recent reports table shows the latest summary.
6. Use the reset button and verify the dashboard state clears without removing evidence files.

## Review Notes

- The dashboard is intentionally minimal and stable rather than flashy.
- It is a thin browser wrapper around the existing Phase 2 engine.
- The review branch is meant to be easy to clone and run locally without any extra infrastructure.
