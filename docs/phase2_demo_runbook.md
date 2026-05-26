# Phase 2 Demo Runbook

This is the short runbook to use during professor review.

## Safe Demo

1. Run the workflow list:

```powershell
npm run phase2:list
```

2. Run the live connectivity check:

```powershell
npm run phase2:verify-live
```

3. Run the primary workflow in dry-run mode:

```powershell
npm run phase2:smoke
```

4. Run the 100+ case primary workflow:

```powershell
npm run phase2:agnet-cis
```

This script is pinned to `--dry-run` so the demo stays deterministic even if `.env` sets `PHASE2_DRY_RUN=false`.

5. Run the bonus workflows if requested:

```powershell
npm run phase2:cis-ods
npm run phase2:full-network
```

## Live Demo

If live credentials are available, either set the environment variables in PowerShell or create a local `.env` file from `.env.example` and run:

```powershell
node src/index.js agnet-cis --cases=120 --live
```

## What To Show The Professor

- the terminal output
- the generated SQLite database
- the JSON and Markdown summary files in `reports/`
- the checklist in `docs/phase2_checklist.md`

## Honest Limitation

Live API stability is controlled by the hosted systems. The suite is written to handle failures cleanly, but it cannot force the external services to be healthy during a demo.
