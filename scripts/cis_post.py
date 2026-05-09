import requests
from config.config import CIS_BASE_URL, HEADERS, MOCK_MODE

def send_to_cis(data):
    if MOCK_MODE:
        return {
            "status": "success",
            "source": "CIS",
            "data": data
        }

    try:
        response = requests.post(
            f"{CIS_BASE_URL}/endpoint",
            json=data,
            headers=HEADERS
        )

        return response.json()

    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }
