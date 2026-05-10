"""Shared helpers for the Phase 1 Farm2Fork API scripts."""

from __future__ import annotations

import json
from typing import Any

import requests
from requests import RequestException, Response


def is_placeholder_api_key(api_key: str | None) -> bool:
    """Detect whether a script is still using an unset placeholder key."""
    if not api_key:
        return True

    normalized = api_key.strip()
    return normalized.startswith(("PASTE_", "REPLACE_", "[REDACTED]"))


def print_response_body(response: Response) -> None:
    """Print JSON when possible and fall back to raw text for other responses."""
    try:
        payload = response.json()
        print("JSON Response:")
        print(json.dumps(payload, indent=2))
    except ValueError:
        body = response.text.strip() or "<empty>"
        print("Response Body:")
        print(body)


def run_request(
    *,
    script_name: str,
    workflow_note: str,
    method: str,
    url: str,
    headers: dict[str, str] | None = None,
    payload: dict[str, Any] | None = None,
    timeout_seconds: int = 30,
    api_key_name: str | None = None,
    api_key_value: str | None = None,
) -> Response | None:
    """Run a single requests call and print readable console output."""
    print(f"=== {script_name} ===")
    print(f"Workflow Intent: {workflow_note}")
    print(f"Request: {method.upper()} {url}")
    print(f"Auth Header: {'present' if headers and 'X-API-Key' in headers else 'not required'}")

    if api_key_name and is_placeholder_api_key(api_key_value):
        print(
            f"Warning: {api_key_name} is still a placeholder. "
            f"Replace it in config/config.py or set the matching environment variable."
        )

    if payload is not None:
        print("Request JSON:")
        print(json.dumps(payload, indent=2))

    try:
        response = requests.request(
            method=method.upper(),
            url=url,
            headers=headers,
            json=payload,
            timeout=timeout_seconds,
        )
        print(f"Status Code: {response.status_code}")
        print_response_body(response)
        return response
    except RequestException as exc:
        print("Error Message:")
        print(str(exc))
        return None
