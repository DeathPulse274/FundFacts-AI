import os
import chromadb

# Define the database path (relative to the project root)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "backend", "chroma_db")

def view_chroma_embeddings(limit=3):
    print("=" * 70)
    print(f"Connecting to ChromaDB at: {DB_PATH}")
    print("=" * 70)
    
    if not os.path.exists(DB_PATH):
        print(f"Error: Database directory not found at {DB_PATH}.")
        print("Please run the ingestion pipeline first to build the vector store.")
        return
        
    try:
        # Initialize client and get collection
        client = chromadb.PersistentClient(path=DB_PATH)
        collection = client.get_collection("fund_facts")
        
        # Get count of items in collection
        total_items = collection.count()
        print(f"Collection 'fund_facts' contains {total_items} total chunks/embeddings.")
        print("-" * 70)
        
        # Fetch records including the actual embedding vectors
        results = collection.get(
            limit=limit,
            include=["embeddings", "documents", "metadatas"]
        )
        
        if not results or not results["ids"]:
            print("No records found in the database.")
            return

        for i in range(len(results["ids"])):
            record_id = results["ids"][i]
            document = results["documents"][i]
            metadata = results["metadatas"][i]
            embedding = results["embeddings"][i]
            
            print(f"\n[Record {i+1}] ID: {record_id}")
            print(f"Scheme Name: {metadata.get('scheme_name', 'N/A')}")
            print(f"Document Type: {metadata.get('document_type', 'N/A')}")
            print(f"Source URL: {metadata.get('source_url', 'N/A')}")
            
            # Print a snippet of the document
            doc_snippet = document.replace('\n', ' ')
            if len(doc_snippet) > 120:
                doc_snippet = doc_snippet[:120] + "..."
            print(f"Doc Snippet: {doc_snippet}")
            
            # Embeddings statistics
            emb_len = len(embedding)
            first_few = [round(x, 5) for x in embedding[:5]]
            print(f"Embedding Vector Dimensions: {emb_len}")
            print(f"Embedding First 5 Values: {first_few} ...")
            print("-" * 50)
            
    except Exception as e:
        print(f"An error occurred while inspecting ChromaDB: {e}")
        
    print("=" * 70)

if __name__ == "__main__":
    # View first 3 embeddings in ChromaDB
    view_chroma_embeddings(limit=3)
