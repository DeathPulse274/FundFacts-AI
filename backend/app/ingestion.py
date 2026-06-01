import os
import json
import re
import pypdf
import chromadb
import torch
from transformers import AutoTokenizer, AutoModel

# Define paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_DIR = os.path.join(BASE_DIR, "data")
RAW_DIR = os.path.join(DATA_DIR, "raw")
METADATA_PATH = os.path.join(DATA_DIR, "metadata.json")
DB_PATH = os.path.join(BASE_DIR, "backend", "chroma_db")

class BGEEmbeddings:
    """
    Custom wrapper to load BGE embeddings directly using HuggingFace transformers
    to avoid import segfaults with the sentence-transformers package on Windows.
    """
    def __init__(self, model_name="BAAI/bge-small-en-v1.5"):
        print(f"Loading tokenizer and model for {model_name}...")
        self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        self.model = AutoModel.from_pretrained(model_name)
        self.model.eval()
        print("Model and tokenizer loaded successfully.")

    def encode(self, texts, batch_size=32, show_progress_bar=False):
        all_embeddings = []
        total_texts = len(texts)
        
        with torch.no_grad():
            for i in range(0, total_texts, batch_size):
                if show_progress_bar:
                    print(f"Embedding batch {i//batch_size + 1}/{(total_texts-1)//batch_size + 1}...")
                batch_texts = texts[i : i + batch_size]
                
                # Tokenize the input texts
                encoded_input = self.tokenizer(
                    batch_texts,
                    padding=True,
                    truncation=True,
                    return_tensors='pt',
                    max_length=512
                )
                
                # Compute token embeddings
                model_output = self.model(**encoded_input)
                
                # BGE model uses the CLS token (index 0) for sentence representation
                sentence_embeddings = model_output[0][:, 0]
                
                # L2 normalize embeddings
                sentence_embeddings = torch.nn.functional.normalize(sentence_embeddings, p=2, dim=1)
                all_embeddings.extend(sentence_embeddings.cpu().tolist())
                
        return all_embeddings

def parse_pdf_text(filepath):
    """
    Extracts clean text from a PDF file page by page.
    """
    text = ""
    try:
        reader = pypdf.PdfReader(filepath)
        for page_num, page in enumerate(reader.pages):
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n\n"
    except Exception as e:
        print(f"Error parsing PDF {filepath}: {e}")
    return text

def clean_extracted_text(text):
    """
    Cleans up whitespace and formatting in extracted text.
    """
    # Unify line endings
    text = text.replace("\r", "\n")
    # Replace multiple spaces with a single space
    text = re.sub(r'[ \t]+', ' ', text)
    # Replace multiple newlines with double newlines
    text = re.sub(r'\n\s*\n+', '\n\n', text)
    return text.strip()

def split_text_into_chunks(text, max_chunk_size=800, overlap=100):
    """
    Splits text into chunks at sentence boundaries to preserve table structures and metrics.
    """
    # Split text into sentences using simple regex
    sentences = re.split(r'(?<=[.!?])\s+', text)
    
    chunks = []
    current_chunk = []
    current_len = 0
    
    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue
        
        sentence_len = len(sentence)
        # If a single sentence exceeds max_chunk_size, split by words
        if sentence_len > max_chunk_size:
            words = sentence.split(' ')
            sub_chunk = []
            sub_len = 0
            for word in words:
                if sub_len + len(word) + 1 > max_chunk_size:
                    chunks.append(' '.join(sub_chunk))
                    # Keep some overlap
                    sub_chunk = sub_chunk[-15:] if len(sub_chunk) > 15 else sub_chunk
                    sub_len = sum(len(w) + 1 for w in sub_chunk)
                sub_chunk.append(word)
                sub_len += len(word) + 1
            if sub_chunk:
                current_chunk = sub_chunk
                current_len = sub_len
            continue
            
        # If adding this sentence exceeds chunk size limit, save current chunk and start new one
        if current_len + sentence_len + 1 > max_chunk_size:
            chunks.append(' '.join(current_chunk))
            
            # Form overlap from last few sentences of previous chunk
            overlap_sentences = []
            overlap_len = 0
            for s in reversed(current_chunk):
                if overlap_len + len(s) + 1 <= overlap:
                    overlap_sentences.insert(0, s)
                    overlap_len += len(s) + 1
                else:
                    break
            current_chunk = overlap_sentences
            current_len = overlap_len
            
        current_chunk.append(sentence)
        current_len += sentence_len + 1
        
    if current_chunk:
        chunks.append(' '.join(current_chunk))
        
    return chunks

def build_context_aware_chunk(chunk_text, meta_entry):
    """
    Prepends key metadata as a header block to the chunk text to inject contextual alignment.
    """
    header = (
        f"Scheme: {meta_entry['scheme_name']}\n"
        f"Document Type: {meta_entry['document_type']}\n"
        f"Source URL: {meta_entry['source_url']}\n"
        f"Last Updated: {meta_entry['last_updated']}\n\n"
    )
    return header + chunk_text

def main():
    print("Starting ingestion pipeline...")
    
    # 1. Load metadata
    if not os.path.exists(METADATA_PATH):
        raise FileNotFoundError(f"Metadata file not found at {METADATA_PATH}. Run download_corpus.py first.")
        
    with open(METADATA_PATH, 'r', encoding='utf-8') as f:
        metadata = json.load(f)
        
    print(f"Loaded {len(metadata)} document mappings from metadata.")
    
    # Initialize embedding model wrapper
    model = BGEEmbeddings("BAAI/bge-small-en-v1.5")
    
    # Initialize ChromaDB client (persistent store)
    os.makedirs(DB_PATH, exist_ok=True)
    print(f"Initializing ChromaDB persistent store at: {DB_PATH}")
    chroma_client = chromadb.PersistentClient(path=DB_PATH)
    
    # Get or create collection (delete first to refresh metadata and avoid duplicate/stale entries)
    try:
        chroma_client.delete_collection(name="fund_facts")
        print("Deleted existing 'fund_facts' collection to refresh metadata.")
    except Exception as e:
        print(f"No existing collection to delete or error: {e}")
        
    collection = chroma_client.get_or_create_collection(name="fund_facts")
    
    all_chunk_texts = []
    all_chunk_metadatas = []
    all_chunk_ids = []
    
    chunk_counter = 0
    
    # 2. Parse and chunk each document
    for doc in metadata:
        filename = doc["filename"]
        filepath = os.path.join(RAW_DIR, filename)
        
        if not os.path.exists(filepath):
            print(f"Warning: File {filepath} not found. Skipping...")
            continue
            
        print(f"Parsing: {filename}...")
        raw_text = parse_pdf_text(filepath)
        clean_text = clean_extracted_text(raw_text)
        
        # Segment text into raw text chunks
        raw_chunks = split_text_into_chunks(clean_text, max_chunk_size=700, overlap=100)
        print(f"-> Generated {len(raw_chunks)} chunks for {filename}")
        
        # Build context-aware chunks
        for idx, rc in enumerate(raw_chunks):
            # Prep chunk representation with metadata header
            context_aware_text = build_context_aware_chunk(rc, doc)
            
            # Prepare database metadata payload
            db_metadata = {
                "filename": doc["filename"],
                "source_url": doc["source_url"],
                "scheme_name": doc["scheme_name"],
                "document_type": doc["document_type"],
                "last_updated": doc["last_updated"],
                "chunk_index": idx
            }
            
            all_chunk_texts.append(context_aware_text)
            all_chunk_metadatas.append(db_metadata)
            all_chunk_ids.append(f"{filename}_chunk_{idx}")
            chunk_counter += 1

    if not all_chunk_texts:
        print("No chunks generated. Ingestion aborted.")
        return
        
    print(f"Generating embeddings for {len(all_chunk_texts)} chunks...")
    embeddings = model.encode(all_chunk_texts, show_progress_bar=True, batch_size=32)
    print("Embeddings generated.")
    
    # 3. Add to ChromaDB collection
    print("Writing chunks and embeddings to ChromaDB collection 'fund_facts'...")
    # Add in batches to avoid any database payload limit issues
    batch_size = 100
    for i in range(0, len(all_chunk_ids), batch_size):
        end_idx = min(i + batch_size, len(all_chunk_ids))
        collection.add(
            ids=all_chunk_ids[i:end_idx],
            documents=all_chunk_texts[i:end_idx],
            embeddings=embeddings[i:end_idx],
            metadatas=all_chunk_metadatas[i:end_idx]
        )
    
    print(f"Ingestion complete! Successfully stored {len(all_chunk_ids)} chunks in ChromaDB.")

if __name__ == "__main__":
    main()
