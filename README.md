# Farm2Fork Phase 1 Integration Test Harness

This repository is the Phase 1 foundation for an automated enterprise integration test suite for the Farm2Fork ecosystem. The project does not re-build AgNet, CIS, or ODS. It acts as a standalone test driver that probes those live systems and prepares the workflow knowledge, scripts, and documentation needed for the larger test suite in later phases.

## Phase 1 Scope

Phase 1 focuses on two outcomes:

1. Test suite recommendations that explain the Farm2Fork workflow, TS1, TS2, and realistic systems-level test cases.
2. Preliminary working scripts that demonstrate live `GET` and `POST` interaction with AgNet, CIS, and ODS.

The recommendation document is in [docs/investigation.md](docs/investigation.md). AI prompt records are in [docs/ai_prompts.md](docs/ai_prompts.md).

## Farm2Fork Workflow Under Test

The current understanding for this project is:

```text
AgNet (supplier inventory and vendor orders)
  -> supplier inventory is committed to Farm2Fork
  -> CIS reserves inbound vendor shipment and updates pooled inventory
  -> ODS creates downstream warehouse/customer delivery orders
  -> delivery workflow and rejections can be observed downstream
```

Phase 1 does not automate the full 100+ call workload yet. It establishes the live API access, payload shape, and workflow coverage that Phase 2 will build on.

## Repository Layout

- `config/config.py`: shared base URLs, API keys, and request timeout.
- `scripts/`: preliminary Phase 1 Python scripts for AgNet, CIS, and ODS.
- `docs/investigation.md`: test suite recommendations and workflow notes.
- `docs/ai_prompts.md`: AI prompt log mapped to files and outputs.
- `run_all.ps1`: sequential runner for professor review.

## Quick Start For Professor Review

Run these commands from the repository root in PowerShell:

```powershell
py -3 -m pip install -r requirements.txt
```

Add the live API keys in one of these two ways:

1. Edit `config/config.py` and replace the placeholder key values.
2. Or set environment variables before running:

```powershell
$env:AGNET_API_KEY = "paste-agnet-key-here"
$env:CIS_API_KEY = "paste-cis-key-here"
$env:ODS_API_KEY = "paste-ods-key-here"
```

Then run every Phase 1 script:

```powershell
powershell -ExecutionPolicy Bypass -File .\run_all.ps1
```

## Individual Script Commands

Each script can also be run independently:

```powershell
py -3 .\scripts\agnet_health.py
py -3 .\scripts\agnet_get_vendors.py
py -3 .\scripts\agnet_submit_order.py
py -3 .\scripts\cis_inventory.py
py -3 .\scripts\cis_shipment.py
py -3 .\scripts\ods_health.py
py -3 .\scripts\ods_post.py
```

## Script Coverage

| Script | Method | Endpoint | Purpose |
| --- | --- | --- | --- |
| `scripts/agnet_health.py` | `GET` | `/api/v1/health` | Confirms AgNet is reachable before authenticated work. |
| `scripts/agnet_get_vendors.py` | `GET` | `/api/v1/vendors` | Retrieves supplier/vendor data used to build valid order payloads. |
| `scripts/agnet_submit_order.py` | `POST` | `/api/v1/orders` | Pushes a sample supplier order into AgNet. |
| `scripts/cis_inventory.py` | `GET` | `/api/v1/inventory/pooled` | Reads pooled warehouse inventory from CIS. |
| `scripts/cis_shipment.py` | `POST` | `/api/v1/vendors/reservations` | Creates an inbound vendor reservation in CIS. |
| `scripts/ods_health.py` | `GET` | `/api/v1/health` | Confirms ODS is reachable before outbound order creation. |
| `scripts/ods_post.py` | `POST` | `/api/v1/orders` | Creates a sample outbound order in ODS. |

## Output Behavior

Each script is designed for quick manual review:

- prints the workflow intent
- prints the request path and whether an auth header is present
- prints the response status code
- prints JSON response bodies when available
- prints readable error messages for timeouts, network failures, and `401` responses

## Configuration Notes

- Base URLs for AgNet, CIS, and ODS are already set in `config/config.py`.
- Authenticated routes require `X-API-Key`.
- The `POST` payloads use realistic enterprise-style sample data, but the AgNet and CIS identifiers may need alignment with the live seed data returned by the vendor list endpoints.

## Known Issue

- During live validation on May 10, 2026, the hosted CIS service intermittently returned `500 Internal Server Error` for `GET /api/v1/inventory/pooled`, `GET /api/v1/vendors/inventory`, and `POST /api/v1/vendors/reservations`.
- The same CIS reservation payload also returned `200 accepted` in a separate run on May 10, 2026, which indicates a hosted service instability rather than a consistent client-side script failure.
- If a CIS `500` appears during professor review, rerun the CIS script or `run_all.ps1` and compare the next response.

## Phase 1 Deliverables In This Repo

- organized GitHub-ready structure
- preliminary live API scripts for AgNet, CIS, and ODS
- workflow recommendation document with narrated cases and diagram
- AI prompt log tied to actual files
- single PowerShell runner for instructor review
