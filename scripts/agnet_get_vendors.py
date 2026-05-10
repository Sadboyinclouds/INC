"""Lists AgNet vendors for the supplier ordering workflow."""

from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from config.config import AGNET_API_KEY, AGNET_BASE_URL, REQUEST_TIMEOUT_SECONDS
from scripts.request_utils import run_request


def main() -> None:
    # Vendor discovery is the first authenticated step for building valid orders.
    headers = {"X-API-Key": AGNET_API_KEY}
    run_request(
        script_name="AgNet Vendor List",
        workflow_note="Retrieve supplier records so the test driver can choose valid vendors and products.",
        method="GET",
        url=f"{AGNET_BASE_URL}/vendors",
        headers=headers,
        timeout_seconds=REQUEST_TIMEOUT_SECONDS,
        api_key_name="AGNET_API_KEY",
        api_key_value=AGNET_API_KEY,
    )


if __name__ == "__main__":
    main()
