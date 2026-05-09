import requests
from config.config import AGNET_BASE_URL, HEADERS, MOCK_MODE

def send_to_agnet(data):
    if MOCK_MODE:
        return {
            "status": "success",
            "source": "AgNet",
            "received": data
        }

    try:
        response = requests.post(
            f"{AGNET_BASE_URL}/endpoint",
            json=data,
            headers=HEADERS
        )

        return response.json()

    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }
