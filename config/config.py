import os

# Central configuration for the Phase 1 Farm2Fork integration scripts.
# Base URLs are fixed for the hosted services; API keys can be pasted here
# or supplied through environment variables before the scripts are run.

REQUEST_TIMEOUT_SECONDS = 30

AGNET_BASE_URL = os.getenv("AGNET_BASE_URL", "http://146.190.243.241:8301/api/v1")
CIS_BASE_URL = os.getenv("CIS_BASE_URL", "http://138.197.144.135:8201/api/v1")
ODS_BASE_URL = os.getenv("ODS_BASE_URL", "http://178.128.226.23:8001/api/v1")

AGNET_API_KEY = os.getenv("AGNET_API_KEY", "rnmhr3mo3wTDOXixi8BF0lTpA-ziln4knstoj5AcBFkbEZNP")
CIS_API_KEY = os.getenv("CIS_API_KEY", "S0MDKZEARVRd-_-ElR6viWycEosPIFNzTlaP8aTQIztJf9vT")
ODS_API_KEY = os.getenv("ODS_API_KEY", "kMJIoWBGA_A5xNOLH86NRc2yha_4N8n5u-r_zAmB6BZvDssj")

