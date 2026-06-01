import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import chromadb
from backend.app.ingestion import BGEEmbeddings, DB_PATH

def main():
    print("Initializing ChromaDB client...")
    chroma_client = chromadb.PersistentClient(path=DB_PATH)
    collection = chroma_client.get_collection(name="fund_facts")
    
    print("Loading BGE embedding model...")
    model = BGEEmbeddings("BAAI/bge-small-en-v1.5")
    
    # Test queries
    queries = [
        "What is the exit load for SBI Small Cap Fund?",
        "What is the lock-in period for SBI Children's Benefit Fund?",
        "How do I download my SBI Mutual Fund account statement?",
        "What is the benchmark index for SBI Nifty Next 50 Index Fund?"
    ]
    
    for query in queries:
        print("\n" + "="*50)
        print(f"Query: '{query}'")
        print("="*50)
        
        # BGE Query embedding needs the search prefix
        # BGE-small-en-v1.5 recommends prepending this prefix to queries
        query_prefix = "Represent this sentence for searching relevant passages: "
        query_text = query_prefix + query
        
        query_embedding = model.encode([query_text], show_progress_bar=False)[0]
        
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=2
        )
        
        for idx in range(len(results["ids"][0])):
            doc_id = results["ids"][0][idx]
            document = results["documents"][0][idx]
            metadata = results["metadatas"][0][idx]
            distance = results["distances"][0][idx] if "distances" in results else None
            
            print(f"\nResult #{idx+1} [ID: {doc_id}, Distance/Score: {distance:.4f} if distance else 'N/A']")
            print(f"Scheme: {metadata['scheme_name']}")
            print(f"Document Type: {metadata['document_type']}")
            print(f"Source URL: {metadata['source_url']}")
            print(f"Snippet:\n{document}")

if __name__ == "__main__":
    main()
