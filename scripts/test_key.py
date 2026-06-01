from dotenv import load_dotenv
import os
import urllib.request
import json

load_dotenv()

key = os.environ.get("GROQ_API_KEY")
print("="*60)
print("Groq API Key Debugger")
print("="*60)
if not key:
    print("Error: No GROQ_API_KEY environment variable found.")
    exit(1)

# Log key representation
print(f"Key loaded raw: {repr(key)}")
stripped_key = key.strip("'\"")
print(f"Key after stripping quotes: {repr(stripped_key)}")
print(f"Key length: {len(stripped_key)}")
print(f"Key prefix: {stripped_key[:10]}...")

# Try a basic request to Groq API
url = "https://api.groq.com/openai/v1/chat/completions"
headers = {
    "Authorization": f"Bearer {stripped_key}",
    "Content-Type": "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}
payload = {
    "model": "llama-3.1-8b-instant",
    "messages": [{"role": "user", "content": "Hello, answer in one word."}],
    "max_tokens": 10
}

req = urllib.request.Request(
    url,
    data=json.dumps(payload).encode("utf-8"),
    headers=headers,
    method="POST"
)

try:
    print("\nSending request to Groq API...")
    with urllib.request.urlopen(req, timeout=5) as response:
        res_data = json.loads(response.read().decode("utf-8"))
        print("\nSUCCESS! Groq API Response:")
        print(res_data["choices"][0]["message"]["content"])
except urllib.error.HTTPError as e:
    print(f"\nAPI Error: HTTP {e.code}: {e.reason}")
    try:
        err_body = e.read().decode("utf-8")
        print("Error Response Body:")
        print(err_body)
    except Exception:
        pass
except Exception as e:
    print(f"\nConnection Error: {e}")
print("="*60)
