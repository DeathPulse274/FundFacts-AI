import subprocess
import sys

try:
    res = subprocess.run(
        [sys.executable, "-u", "backend/app/ingestion.py"],
        capture_output=True,
        text=True,
        cwd="d:\\AI-projects\\FundFacts AI"
    )
    with open("ingestion_debug.log", "w", encoding="utf-8") as f:
        f.write("STDOUT:\n")
        f.write(res.stdout)
        f.write("\nSTDERR:\n")
        f.write(res.stderr)
        f.write(f"\nEXIT CODE: {res.returncode}\n")
    print(f"Executed with exit code {res.returncode}. Log written to ingestion_debug.log.")
except Exception as e:
    with open("ingestion_debug.log", "w", encoding="utf-8") as f:
        f.write(f"Exception: {e}\n")
    print(f"Exception occurred: {e}")
