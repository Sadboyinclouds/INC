"""Connectivity check for the ODS order and delivery service."""

from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from config.config import ODS_BASE_URL, REQUEST_TIMEOUT_SECONDS
from scripts.request_utils import run_request


def main() -> None:
    # Health confirms the downstream ODS service is online before order submission.
    run_request(
        script_name="ODS Health Check",
        workflow_note="Confirm the downstream order and delivery service is reachable.",
        method="GET",
        url=f"{ODS_BASE_URL}/health",
        timeout_seconds=REQUEST_TIMEOUT_SECONDS,
    )


if __name__ == "__main__":
    main()
