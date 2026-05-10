"""Submits a sample supplier order into AgNet."""

from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from config.config import AGNET_API_KEY, AGNET_BASE_URL, REQUEST_TIMEOUT_SECONDS
from scripts.request_utils import run_request


def build_payload() -> dict:
    # These IDs should be aligned to the live vendor data returned by agnet_get_vendors.py.
    return {
        "vendorId": "HEARTHSTONE-HARVEST-FARMS",
        "manifest": [
            {
                "productId": "PROD-CARROTS",
                "quantityOrder": 5,
            }
        ],
    }


def main() -> None:
    headers = {
        "X-API-Key": AGNET_API_KEY,
        "Content-Type": "application/json",
    }
    run_request(
        script_name="AgNet Submit Order",
        workflow_note="Push a supplier order into AgNet to exercise vendor inventory and order acceptance logic.",
        method="POST",
        url=f"{AGNET_BASE_URL}/orders",
        headers=headers,
        payload=build_payload(),
        timeout_seconds=REQUEST_TIMEOUT_SECONDS,
        api_key_name="AGNET_API_KEY",
        api_key_value=AGNET_API_KEY,
    )


if __name__ == "__main__":
    main()
