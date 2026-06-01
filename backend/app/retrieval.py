import os
import re
import chromadb
from backend.app.ingestion import BGEEmbeddings, DB_PATH

# Initialize the embedding model globally for reuse
_embeddings_model = None

def get_embeddings_model():
    global _embeddings_model
    if _embeddings_model is None:
        _embeddings_model = BGEEmbeddings("BAAI/bge-small-en-v1.5")
    return _embeddings_model

# Mapping of scheme names to common query keywords
SCHEME_KEYWORDS = {
    "SBI Small Cap Fund": ["small cap", "smallcap", "small & midcap", "midcap"],
    "SBI Nifty Next 50 Index Fund": ["index", "nifty next", "next 50", "nifty next 50"],
    "SBI Children's Benefit Fund Investment Plan": ["children", "child", "children's benefit", "childrens"],
    "SBI Gold Fund": ["gold", "gold fund"],
    "SBI Magnum Multiplier Fund": ["multiplier", "magnum", "magnum multiplier"]
}

def detect_scheme_from_query(query):
    """
    Parses the query text to identify which mutual fund scheme is mentioned.
    Returns the official scheme name or None if no specific scheme is matched.
    """
    query_lower = query.lower()
    for scheme_name, keywords in SCHEME_KEYWORDS.items():
        for kw in keywords:
            if kw in query_lower:
                return scheme_name
    return None

def retrieve_chunks(query, n_results=3):
    """
    Retrieves the most semantically and keyword-relevant context chunks from ChromaDB.
    Enforces scheme-level metadata filtering to prevent cross-fund leakage.
    """
    # 1. Detect scheme for strict metadata filtering
    detected_scheme = detect_scheme_from_query(query)
    
    # Initialize Chroma client and get collection
    chroma_client = chromadb.PersistentClient(path=DB_PATH)
    collection = chroma_client.get_collection(name="fund_facts")
    
    # 2. Build metadata filter: restrict search to the target scheme and general/regulatory documents
    where_clause = None
    if detected_scheme:
        where_clause = {
            "$or": [
                {"scheme_name": detected_scheme},
                {"scheme_name": "general"},
                {"scheme_name": "regulatory"}
            ]
        }
        print(f"Applying metadata filter: {where_clause}")
    else:
        print("No specific scheme detected. Querying across all documents.")
        
    # 3. Generate query embedding (BGE requires prefix for query texts)
    model = get_embeddings_model()
    bge_query_prefix = "Represent this sentence for searching relevant passages: "
    query_text = bge_query_prefix + query
    query_embedding = model.encode([query_text], show_progress_bar=False)[0]
    
    # 4. Fetch top-K matches from ChromaDB
    db_results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(n_results * 2, 8),  # Retrieve slightly more for hybrid reranking
        where=where_clause
    )
    
    if not db_results or not db_results["ids"] or not db_results["ids"][0]:
        return []
        
    # 5. Hybrid Reranking: Combine semantic similarity (distance) and keyword matching score
    # Extract query words for term overlap check (ignoring short stopwords)
    query_words = [w.lower() for w in re.findall(r'\w+', query) if len(w) > 2]
    
    reranked_results = []
    
    for idx in range(len(db_results["ids"][0])):
        doc_id = db_results["ids"][0][idx]
        document = db_results["documents"][0][idx]
        metadata = db_results["metadatas"][0][idx]
        distance = db_results["distances"][0][idx]
        
        # Calculate simple keyword overlap score
        keyword_score = 0
        doc_lower = document.lower()
        for word in query_words:
            # Count word matches, giving weight to exact hits
            keyword_score += doc_lower.count(word)
            
        # Standardize combined score: lower is better (distance minus weighted keyword score)
        # ChromaDB cosine distance range is 0.0 to 2.0 (lower means more similar)
        hybrid_score = distance - (0.05 * keyword_score)
        
        reranked_results.append({
            "id": doc_id,
            "document": document,
            "metadata": metadata,
            "distance": distance,
            "hybrid_score": hybrid_score
        })
        
    # Sort results by hybrid_score ascending (lowest score is best match)
    reranked_results.sort(key=lambda x: x["hybrid_score"])
    
    # Return top-K reranked chunks
    return reranked_results[:n_results]
