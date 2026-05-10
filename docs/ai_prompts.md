# AI Prompt Log

This file records the prompts used to draft or refine the Phase 1 repository. All generated output was reviewed manually, compared against the live API contracts, and adjusted to fit the Farm2Fork workflow.

## Prompt 1

**Purpose:** establish the AgNet connectivity probe.

**Prompt used:**

```text
Generate a small Python requests script that calls the AgNet health endpoint at /api/v1/health. Keep it simple, add comments, catch request exceptions, and print the status code plus JSON response.
```

**Files influenced:**

- `scripts/agnet_health.py`

**Manual adjustments after AI output:**

- aligned the script to the shared repo structure
- added repo-root import handling
- standardized console output through a shared helper

## Prompt 2

**Purpose:** create an authenticated supplier discovery call for AgNet.

**Prompt used:**

```text
Generate a Python requests script for GET /api/v1/vendors using an X-API-Key header. The script is part of a Farm2Fork integration test harness and should print readable output for professor review.
```

**Files influenced:**

- `scripts/agnet_get_vendors.py`

**Manual adjustments after AI output:**

- verified the route against the live AgNet OpenAPI document
- added placeholder-key warning behavior
- improved the workflow comment to explain why vendor discovery matters

## Prompt 3

**Purpose:** draft the AgNet supplier order script.

**Prompt used:**

```text
Create a Python requests POST example for AgNet /api/v1/orders with a vendorId and manifest payload. This is for a Phase 1 enterprise integration testing project, not a generic demo, so explain the business intent in comments and handle request failures cleanly.
```

**Files influenced:**

- `scripts/agnet_submit_order.py`

**Manual adjustments after AI output:**

- checked the payload fields against the live `PlaceOrderRequest` schema
- kept the script readable and independent
- documented that vendor and product identifiers may need alignment to live seed data

## Prompt 4

**Purpose:** create CIS inventory and reservation coverage.

**Prompt used:**

```text
Generate two simple Python requests scripts for the CIS service: one for GET /api/v1/inventory/pooled and one for POST /api/v1/vendors/reservations. Use X-API-Key authentication, add comments, try/except handling, and readable console output.
```

**Files influenced:**

- `scripts/cis_inventory.py`
- `scripts/cis_shipment.py`

**Manual adjustments after AI output:**

- verified the routes and request schema against the live CIS OpenAPI document
- rewrote the reservation payload to look like inbound supplier stock reaching the warehouse
- standardized error handling and output

## Prompt 5

**Purpose:** add ODS coverage required by the assignment.

**Prompt used:**

```text
Generate two preliminary Phase 1 scripts for the ODS service: a health check and a POST order example. Use Python requests only, include comments, handle request failures, and write the payload as a realistic outbound warehouse order.
```

**Files influenced:**

- `scripts/ods_health.py`
- `scripts/ods_post.py`

**Manual adjustments after AI output:**

- confirmed the ODS routes from the live OpenAPI document
- validated the `CreateOrderRequest` schema before finalizing the payload
- aligned the terminology to Farm2Fork warehouse-to-delivery flow

## Prompt 6

**Purpose:** improve the Phase 1 repo documentation.

**Prompt used:**

```text
Rewrite this README so a professor can review a Farm2Fork enterprise integration testing repository quickly. Include project purpose, workflow, setup, exact commands, and what each script does.
```

**Files influenced:**

- `README.md`

**Manual adjustments after AI output:**

- removed generic wording
- added exact PowerShell quick-start commands
- tied the README to the assignment language for Phase 1

## Prompt 7

**Purpose:** record the solution recommendations document in markdown.

**Prompt used:**

```text
Write a concise Phase 1 investigation document for a Farm2Fork automated integration test suite. Cover AgNet, CIS, and ODS roles, TS1, TS2, a systems workflow diagram, and two narrated integration test cases. Keep the language practical and avoid generic AI style.
```

**Files influenced:**

- `docs/investigation.md`

**Manual adjustments after AI output:**

- aligned the workflow to the corrected AgNet -> CIS -> ODS sequence
- made the test cases concrete and grade-facing
- kept the scope clearly separated from later Phase 2 and Phase 3 work
