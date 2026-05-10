"""Creates a sample outbound order in ODS."""

from datetime import datetime, timezone
from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from config.config import ODS_API_KEY, ODS_BASE_URL, REQUEST_TIMEOUT_SECONDS
from scripts.request_utils import run_request


def build_payload() -> dict:
    timestamp = datetime.now(timezone.utc)

    # This payload models a warehouse-ready outbound order moving toward delivery.
    return {
        "warehouseOrderNumber": f"WH-PHASE1-WATERLOO-{timestamp.strftime('%Y%m%d%H%M%S')}",
        "destination": {
            "addressLine1": "200 University Ave W",
            "city": "Waterloo",
            "province": "ON",
            "postalCode": "N2L3G1",
        },
        "specialRequirements": {
            "refrigeration": True,
            "dropOff": True,
        },
    }


def main() -> None:
    headers = {
        "X-API-Key": ODS_API_KEY,
        "Content-Type": "application/json",
    }
    run_request(
        script_name="ODS Create Order",
        workflow_note="Push a warehouse-side order into ODS to exercise outbound delivery creation.",
        method="POST",
        url=f"{ODS_BASE_URL}/orders",
        headers=headers,
        payload=build_payload(),
        timeout_seconds=REQUEST_TIMEOUT_SECONDS,
        api_key_name="ODS_API_KEY",
        api_key_value=ODS_API_KEY,
    )


if __name__ == "__main__":
    main()
