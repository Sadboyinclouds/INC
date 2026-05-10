"""Connectivity check for the AgNet supplier inventory service."""

from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from config.config import AGNET_BASE_URL, REQUEST_TIMEOUT_SECONDS
from scripts.request_utils import run_request


def main() -> None:
    # Health confirms the hosted AgNet API is online before authenticated calls.
    run_request(
        script_name="AgNet Health Check",
        workflow_note="Confirm AgNet is reachable before running vendor or order probes.",
        method="GET",
        url=f"{AGNET_BASE_URL}/health",
        timeout_seconds=REQUEST_TIMEOUT_SECONDS,
    )


if __name__ == "__main__":
    main()
