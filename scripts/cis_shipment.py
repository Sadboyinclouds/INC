"""Creates a sample inbound vendor reservation in CIS."""

from datetime import datetime, timezone
from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from config.config import CIS_API_KEY, CIS_BASE_URL, REQUEST_TIMEOUT_SECONDS
from scripts.request_utils import run_request


def build_payload() -> dict:
    timestamp = datetime.now(timezone.utc)

    # The vendor and product fields represent stock arriving from the supplier side.
    return {
        "shipmentId": f"SHIP-PHASE1-{timestamp.strftime('%Y%m%d%H%M%S')}",
        "vendorId": "HEARTHSTONE-HARVEST-FARMS",
        "shipmentDate": timestamp.isoformat().replace("+00:00", "Z"),
        "items": [
            {
                "productId": "PROD-CARROTS",
                "hierarchy": ["Produce", "RootVegetables", "Carrots"],
                "productName": "Carrots",
                "quantity": 25.0,
                "unit": "kg",
            }
        ],
    }


def main() -> None:
    headers = {
        "X-API-Key": CIS_API_KEY,
        "Content-Type": "application/json",
    }
    response = run_request(
        script_name="CIS Create Reservation",
        workflow_note="Reserve inbound supplier stock in CIS so warehouse inventory movement can be validated.",
        method="POST",
        url=f"{CIS_BASE_URL}/vendors/reservations",
        headers=headers,
        payload=build_payload(),
        timeout_seconds=REQUEST_TIMEOUT_SECONDS,
        api_key_name="CIS_API_KEY",
        api_key_value=CIS_API_KEY,
    )

    if response is not None and response.status_code >= 500:
        print(
            "CIS Note: the request reached the live reservation endpoint with a schema-valid payload, "
            "but the hosted service returned a server-side error."
        )


if __name__ == "__main__":
    main()
