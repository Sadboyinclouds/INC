"""Retrieves pooled warehouse inventory from CIS."""

from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from config.config import CIS_API_KEY, CIS_BASE_URL, REQUEST_TIMEOUT_SECONDS
from scripts.request_utils import run_request


def main() -> None:
    # Pooled inventory shows what CIS currently exposes to warehouse fulfillment.
    headers = {"X-API-Key": CIS_API_KEY}
    response = run_request(
        script_name="CIS Pooled Inventory",
        workflow_note="Read warehouse-side pooled inventory before and after inbound reservation activity.",
        method="GET",
        url=f"{CIS_BASE_URL}/inventory/pooled",
        headers=headers,
        timeout_seconds=REQUEST_TIMEOUT_SECONDS,
        api_key_name="CIS_API_KEY",
        api_key_value=CIS_API_KEY,
    )

    if response is not None and response.status_code >= 500:
        print("CIS Note: /inventory/pooled returned a server-side error. Trying /vendors/inventory as a live fallback.")
        run_request(
            script_name="CIS Vendor Inventory Fallback",
            workflow_note="Fallback read to confirm the CIS inventory service is still reachable when pooled inventory is failing.",
            method="GET",
            url=f"{CIS_BASE_URL}/vendors/inventory",
            headers=headers,
            timeout_seconds=REQUEST_TIMEOUT_SECONDS,
            api_key_name="CIS_API_KEY",
            api_key_value=CIS_API_KEY,
        )


if __name__ == "__main__":
    main()
