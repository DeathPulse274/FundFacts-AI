import os
from download_corpus import CORPUS, generate_pdf

def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    raw_dir = os.path.join(base_dir, "data", "raw")
    
    for item in CORPUS:
        filename = item["filename"]
        filepath = os.path.join(raw_dir, filename)
        
        is_valid_pdf = False
        if os.path.exists(filepath):
            with open(filepath, 'rb') as f:
                header = f.read(4)
                if header == b'%PDF':
                    is_valid_pdf = True
        
        if not is_valid_pdf:
            print(f"File {filename} is not a valid PDF. Regenerating using reportlab high-fidelity fallback...")
            if os.path.exists(filepath):
                os.remove(filepath)
            generate_pdf(filepath, item["title"], item["content"])
        else:
            print(f"File {filename} is a valid PDF.")

if __name__ == "__main__":
    main()
