import os
import re
import urllib.request
import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from dotenv import load_dotenv

# Load environment variables from a local .env file
load_dotenv()

from backend.app.guardrails import check_input_safety, validate_output
from backend.app.retrieval import retrieve_chunks

app = FastAPI(title="Mutual Fund Facts-Only FAQ Assistant API")

# Configure CORS so React frontend can request resources
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure frontend and assets directories exist before mounting
if not os.path.exists("frontend"):
    os.makedirs("frontend", exist_ok=True)
assets_dir = os.path.join("frontend", "assets")
if not os.path.exists(assets_dir):
    os.makedirs(assets_dir, exist_ok=True)

# Mount the compiled assets directory
app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")
app.mount("/static", StaticFiles(directory="frontend"), name="static")

@app.get("/")
async def read_index():
    index_path = os.path.join("frontend", "index.html")
    if not os.path.exists(index_path):
        # Create a basic index.html placeholder temporarily to avoid 404
        with open(index_path, "w", encoding="utf-8") as f:
            f.write("<!DOCTYPE html><html><body>Initializing...</body></html>")
    return FileResponse(index_path)


class ChatRequest(BaseModel):
    query: str

class ChatResponse(BaseModel):
    answer: str
    source_url: str
    last_updated: str
    is_refusal: bool

# Whitelisted Mutual Fund Schemes list
SCHEMES = [
    {"id": "sbi-small-cap", "name": "SBI Small Cap Fund"},
    {"id": "sbi-nifty-next-50", "name": "SBI Nifty Next 50 Index Fund"},
    {"id": "sbi-childrens-benefit", "name": "SBI Children's Benefit Fund Investment Plan"},
    {"id": "sbi-gold-fund", "name": "SBI Gold Fund"},
    {"id": "sbi-magnum-multiplier", "name": "SBI Magnum Multiplier Fund"}
]

@app.get("/api/schemes")
async def get_schemes():
    return SCHEMES

def generate_fallback_answer(query: str, best_chunk: dict) -> str:
    """
    Structured parser fallback engine that extracts facts directly from the retrieved chunk
    and formats them into a compliant response when no LLM API key is present.
    """
    doc_text = best_chunk["document"]
    meta = best_chunk["metadata"]
    
    # Strip metadata headers to get plain text
    content_text = doc_text
    if "\n\n" in doc_text:
        content_text = doc_text.split("\n\n", 1)[1]
        
    sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', content_text) if s.strip()]
    query_lower = query.lower()
    
    # Look for relevant sentences based on key metrics in query
    keywords = []
    if "exit load" in query_lower or "exit" in query_lower or "load" in query_lower:
        keywords = ["exit", "load", "redeem"]
    elif "expense" in query_lower or "ratio" in query_lower:
        keywords = ["expense", "ratio", "per annum"]
    elif "sip" in query_lower or "minimum" in query_lower:
        keywords = ["minimum", "sip", "purchase", "invest"]
    elif "lock-in" in query_lower or "lock in" in query_lower or "lockin" in query_lower:
        keywords = ["lock-in", "lock in", "majority", "years"]
    elif "benchmark" in query_lower or "index" in query_lower:
        keywords = ["benchmark", "index", "tri"]
    elif "nav" in query_lower or "net asset value" in query_lower:
        keywords = ["nav", "net asset value"]
    elif "manager" in query_lower or "management" in query_lower or "managed" in query_lower:
        keywords = ["manager", "managed", "srinivasan", "sethi", "sharma"]
        
    matched_sentences = []
    for s in sentences:
        s_lower = s.lower()
        if any(k in s_lower for k in keywords):
            matched_sentences.append(s)
            
    if not matched_sentences:
        # Take the first two sentences of the document chunk as fallback
        matched_sentences = sentences[:2]
        
    answer_body = " ".join(matched_sentences[:2])
    citation_link = f"[{meta['document_type']} Link]({meta['source_url']})"
    
    # Format according to length, citation, and footer constraints
    formatted_answer = f"{answer_body} For official details, please see the {citation_link}. Last updated from sources: {meta['last_updated']}"
    return formatted_answer

def call_groq_api(query: str, context_text: str, meta: dict) -> str:
    """
    Invokes the Groq Chat Completion API to generate a facts-only response.
    """
    groq_api_key = os.environ.get("GROQ_API_KEY")
    if groq_api_key:
        groq_api_key = groq_api_key.strip("'\"")
    if not groq_api_key:
        raise ValueError("GROQ_API_KEY not found in environment.")
        
    system_prompt = (
        "You are a facts-only mutual fund FAQ assistant. Answer the user query using ONLY the provided context.\n"
        "Follow these strict constraints:\n"
        "1. Length: Keep the response under 3 sentences.\n"
        "2. Citation: Include exactly one markdown citation link pointing to the source URL in the context.\n"
        "3. Footer: End the response with a footer of the format 'Last updated from sources: <date>' using the date in the context.\n"
        "4. Tone: Remain completely objective. Do not provide any advice, comparison, or opinion."
    )
    
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {groq_api_key}",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    
    payload = {
        "model": "llama-3.1-8b-instant",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Context:\n{context_text}\n\nQuery: {query}"}
        ],
        "temperature": 0.0,
        "max_tokens": 150
    }
    
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST"
    )
    
    with urllib.request.urlopen(req, timeout=8) as response:
        res_data = json.loads(response.read().decode("utf-8"))
        return res_data["choices"][0]["message"]["content"].strip()

@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    query = request.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty.")
        
    # 1. Run Input Guardrail Checks
    is_safe, block_type, refusal_msg = check_input_safety(query)
    if not is_safe:
        return ChatResponse(
            answer=refusal_msg,
            source_url="https://www.amfiindia.com",
            last_updated="2026-05-30",
            is_refusal=True
        )
        
    # 2. Retrieve Relevant Context Chunks
    retrieved_chunks = retrieve_chunks(query, n_results=2)
    
    if not retrieved_chunks:
        # Fallback refusal if nothing matches
        return ChatResponse(
            answer="I cannot find facts answering this query in the official sources. For official information, please visit [AMFI India](https://www.amfiindia.com) or [SEBI](https://www.sebi.gov.in).",
            source_url="https://www.amfiindia.com",
            last_updated="2026-05-30",
            is_refusal=True
        )
        
    best_chunk = retrieved_chunks[0]
    meta = best_chunk["metadata"]
    
    # If the match relevance is extremely poor, trigger safe refusal
    # Cosine distance > 0.65 indicates poor match for BGE-small
    if best_chunk["distance"] > 0.65:
        return ChatResponse(
            answer="I cannot find facts answering this query in the official sources. For official information, please visit [AMFI India](https://www.amfiindia.com) or [SEBI](https://www.sebi.gov.in).",
            source_url=meta["source_url"],
            last_updated=meta["last_updated"],
            is_refusal=True
        )
        
    # Combine retrieved chunks as the context text
    context_text = "\n\n".join([c["document"] for c in retrieved_chunks])
    
    # 3. Generate Answer (using Groq LLM or falling back to local rule-based extractor)
    answer = None
    groq_api_key = os.environ.get("GROQ_API_KEY")
    if groq_api_key:
        groq_api_key = groq_api_key.strip("'\"")
    
    if groq_api_key:
        try:
            print("Invoking Groq API for Chat...")
            raw_answer = call_groq_api(query, context_text, meta)
            # Run output guardrail
            if validate_output(raw_answer):
                answer = raw_answer
            else:
                print("LLM output failed guardrails. Falling back to rule-based generation.")
        except Exception as e:
            print(f"Error calling Groq API: {e}. Falling back to rule-based generation.")
            
    if not answer:
        print("Using rule-based fallback generation...")
        answer = generate_fallback_answer(query, best_chunk)
        
    return ChatResponse(
        answer=answer,
        source_url=meta["source_url"],
        last_updated=meta["last_updated"],
        is_refusal=False
    )
