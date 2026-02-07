import requests

BASE_URL = "http://127.0.0.1:8000"

# 1️⃣ Health check
response = requests.get(f"{BASE_URL}/")
print("Health:", response.json())

# 2️⃣ Upload PDF
files = {
    "file": open("uploads/4fe75d3b-dde9-46ad-8eed-8c0173eec0f7_37_Exp-8_DevopsLab.pdf", "rb")
}

upload_response = requests.post(
    f"{BASE_URL}/upload",
    files=files
)

print("Upload:", upload_response.json())

# 3️⃣ Query document
query_payload = {
    "question": "what is aim of experiment?"
}

query_response = requests.post(
    f"{BASE_URL}/query",
    json=query_payload
)

print("Query:", query_response.json())
