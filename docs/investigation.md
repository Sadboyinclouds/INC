# Phase 1 Investigation And Test Suite Recommendations

## Project Objective

The goal of this project is to build a standalone automated integration test harness for the Farm2Fork environment. The test harness is not a replacement for AgNet, CIS, or ODS. Its job is to drive those systems, observe their responses, and confirm that business events move through the enterprise workflow correctly.

Phase 1 focuses on preparation:

- confirm live API access to the hosted systems
- understand how the business workflow moves across system boundaries
- design the shape of the future test suite so TS1 and TS2 can be met in later phases

## System Understanding

### AgNet

AgNet is the supplier-facing inventory and ordering service. In this project it represents the upstream source of vendor stock and supplier order activity. The preliminary scripts use AgNet to:

- confirm the service is alive
- list vendors
- submit a supplier order

### CIS

CIS is the warehouse-side inventory service. It represents the stage where supplier stock is reserved, received, and reflected in pooled inventory for fulfillment. The preliminary scripts use CIS to:

- read pooled inventory
- create a vendor shipment reservation

### ODS

For this project, ODS is treated as the downstream order and delivery workflow service. Its live API exposes order creation, order listing, truck information, event information, and rejection reporting. The preliminary scripts use ODS to:

- confirm the service is alive
- create an outbound warehouse order

## Recommended Systems-Level Workflow

The test harness should model the business flow below:

```text
AgNet
(supplier inventory and vendor order intake)
    ->
supplier order is accepted and inventory is committed
    ->
CIS
(inbound shipment reservation and pooled warehouse inventory)
    ->
warehouse inventory is available for fulfillment
    ->
ODS
(outbound order creation, delivery handling, and rejection tracking)
```

This is the workflow the test suite should validate, not isolated endpoint behavior.

## TS1 Recommendation

TS1 requires the test suite to act as a driver application and generate over 100 calls of meaningful system interaction across two or more active systems.

Recommended Phase 2 implementation:

- generate batches of supplier orders in AgNet
- reserve corresponding inbound stock movements in CIS
- create downstream outbound orders in ODS
- capture each response and classify it as accepted, rejected, or retriable
- persist a summary of the run for later review

The important point is volume with coordination. A high call count only matters if the test harness catches and interprets the downstream responses.

## TS2 Recommendation

TS2 requires a simple Test Administrator web app.

Recommended Phase 3 implementation:

- a minimal web UI to launch a new run
- a reset action for test-state cleanup
- a results screen that shows started, passed, failed, and rejected counts
- drill-down links to the stored run summary and response details

The UI should sit on top of the Phase 2 test engine rather than duplicate test logic.

## Narrated Integration Test Cases

### Test Case 1: Successful Supplier-To-Warehouse-To-Delivery Flow

1. The harness reads AgNet vendors and chooses a valid supplier and product.
2. The harness submits a supplier order to AgNet.
3. The harness records whether AgNet accepted the order and captures the returned identifiers.
4. The harness creates a matching vendor reservation in CIS to represent inbound stock moving into the warehouse.
5. The harness reads CIS pooled inventory to confirm the warehouse-side state can be observed.
6. The harness creates an outbound order in ODS for downstream delivery handling.
7. The run summary marks the case as passed only if each system returns the expected class of response.

This case proves that the test harness understands the business handoff from supplier inventory to warehouse handling to downstream order dispatch.

### Test Case 2: Invalid Upstream Data Or Insufficient Stock

1. The harness submits an AgNet order with an invalid vendor, invalid product, or quantity that exceeds stock.
2. The harness expects AgNet to reject the request cleanly rather than partially accept it.
3. The harness records the rejection response and verifies that no downstream CIS reservation is created for that failed order.
4. The harness also blocks ODS order creation because the upstream workflow never reached a valid warehouse-ready state.
5. The run summary marks the case as passed only if the rejection is caught and the downstream steps are skipped intentionally.

This case proves that the test harness can observe and enforce proper failure boundaries between systems.

## Phase 1 Script Set

The current repository delivers these preliminary live probes:

- `agnet_health.py`
- `agnet_get_vendors.py`
- `agnet_submit_order.py`
- `cis_inventory.py`
- `cis_shipment.py`
- `ods_health.py`
- `ods_post.py`

Together they provide:

- live `GET` coverage for AgNet, CIS, and ODS
- live `POST` coverage for AgNet, CIS, and ODS
- shared configuration for endpoints and API keys
- readable console output for quick manual review

## Phase 1 Recommendation Summary

The repository is structured correctly for Phase 1 once the live API keys are inserted. It demonstrates understanding of the real Farm2Fork workflow, includes preliminary scripts for the required systems, and lays out a practical path to Phase 2 automation and Phase 3 UI work without mixing those phases prematurely.
