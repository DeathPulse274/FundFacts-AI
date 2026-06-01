# Architecture Design: Mutual Fund Facts-Only FAQ Assistant

This document outlines the system architecture for the RAG-based Mutual Fund Facts-Only FAQ Assistant. The system is designed to provide retail investors and support teams with objective, verifiable, and source-backed answers to queries regarding selected Mutual Fund schemes, using **Groww** as the product context.

---

## 1. System Overview

The Mutual Fund FAQ Assistant uses a **Retrieval-Augmented Generation (RAG)** architecture. It restricts the knowledge base of a Large Language Model (LLM) to a curated corpus of official documents (AMC factsheets, KIM, SID, AMFI/SEBI pages). The system enforces strict compliance guardrails to prevent investment advice, hypothetical calculations, and opinion-based responses.

```mermaid
graph TD
    %% Corpus ingestion
    subgraph Data Ingestion Pipeline
        SCH[GitHub Actions Scheduler<br/>Daily 10:30 AM IST] -->|Triggers Job| B[Document Parser]
        A[Official Sources: AMC, AMFI, SEBI] -->|Download PDFs/HTML| B
        B -->|Extract Text & Metadata| C[Chunking & Vectorization]
        C -->|Embeddings| D[(Vector Database)]
    end

    %% User Query & RAG
    subgraph Query & Retrieval Pipeline
        User((User)) -->|Query| E[Frontend UI]
        E -->|Request| F[Backend API]
        F -->|Semantic Query| G[Retrieval Engine]
        G -->|Filter by Scheme / Fetch Context| D
        D -->|Retrieve Relevant Chunks| G
        G -->|Formatted Context + Guardrail Prompts| H[LLM Generation Engine]
    end

    %% Generation and Response
    subgraph LLM & Guardrails
        H -->|Verify Citation & Length| I[Guardrails / Refusal Handler]
        I -->|Output validation / Refusal link| F
        F -->|JSON Response| E
        E -->|Render facts + source link| User
    end

    style Data Ingestion Pipeline fill:#f5f7fa,stroke:#cbd5e1,stroke-width:2px;
    style Query & Retrieval Pipeline fill:#ecfdf5,stroke:#a7f3d0,stroke-width:2px;
    style LLM & Guardrails fill:#fff7ed,stroke:#fed7aa,stroke-width:2px;
```

---

## 2. Key Architectural Objectives

1. **Facts-Only Retrieval**: Restrict the model's answering capability exclusively to the ingested corpus.
2. **Source Verifiability**: Ensure every answer can be traced to a single official citation link.
3. **Strict Compliance Guardrails**: Implement automated refusal logic for advice/comparison queries.
4. **Low Latency & High Performance**: Build a lightweight retrieval pipeline suitable for real-time customer support.

---

## 3. Component Details

### 3.1 Data Ingestion & Preprocessing Pipeline
* **Corpus Definition**: 
  - Curates 15–25 official URLs covering 3–5 schemes from a single AMC.
  - Documents include **Scheme Information Documents (SID)**, **Key Information Memorandums (KIM)**, **factsheets**, and **AMFI/SEBI guidance pages**.
* **Document Parser**:
  - Extracts text from PDFs and HTML documents.
  - Generates structural metadata for each chunk:
    ```json
    {
      "source_url": "https://groww.in/mutual-funds/sbi-small-midcap-fund-direct-growth",
      "scheme_name": "SBI Small & Midcap Fund",
      "document_type": "Groww Webpage",
      "last_updated": "2026-05-30"
    }
    ```
* **Chunking Strategy**: 
  - Overlapping chunking (e.g., 500-1000 characters with 100-character overlap) to maintain contextual continuity.
  - Hierarchical chunking (by section/header) to keep tabular information (like expense ratios or exit loads) intact.
* **Embedding Model**:
  - Encodes text chunks into high-dimensional vector representations using a high-quality BGE model (e.g., `BAAI/bge-large-en-v1.5` or `BAAI/bge-small-en-v1.5`), which is highly optimized for semantic retrieval of financial and factual texts.

### 3.2 Storage & Vector Database
* **Vector Database (e.g., Chroma, FAISS, or Qdrant)**:
  - Stores high-dimensional chunk vectors.
  - Indexes metadata to support fast pre-filtering (e.g., querying specifically against `scheme_name = 'SBI Small & Midcap Fund'`).
* **Relational / File Storage**:
  - Stores raw document mappings and cache indexes for reference.

### 3.3 Retrieval Engine
* **Query Preprocessing**:
  - Detects target mutual fund scheme(s) mentioned in the query.
  - Determines if the query is factual or advisory.
* **Hybrid Search & Metadata Filtering**:
  - Combines Dense Retrieval (Vector Similarity) and Sparse Retrieval (BM25 Keyword Search) to accurately locate specific numbers (e.g., "0.75% exit load").
  - Applies strict metadata filters to only search chunks matching the target scheme, avoiding cross-scheme confusion.
* **Context Construction**:
  - Combines top-K retrieved chunks (typically K=3 to K=5) along with their source URLs and last updated timestamps.

### 3.4 LLM Generation & Guardrails Engine
* **LLM Engine**:
  - Utilizes a high-performance open LLM (e.g., Llama 3 70B / 8B) hosted via **Groq** for ultra-low latency inference with zero-shot prompting.
* **System Prompting & Constraints**:
  - Instructs the model to answer **only** if the information is present in the provided context.
  - **Length Constraint**: Enforces a maximum response length of **3 sentences**.
  - **Citation Constraint**: Insists on **exactly one citation link** from the context.
  - **Footer Constraint**: Formats output to include a `"Last updated from sources: <date>"` footer.
* **Guardrails & Refusal Handler**:
  - **Input Guard**: Screens for words indicating advice or opinion (e.g., "should I invest", "better returns", "which is best").
  - **Output Guard**: Re-verifies that the generated answer has an official URL and is strictly objective.
  - **Fallback Refusal**: If a query is identified as advisory, performance-calculating, or not answered by the corpus, it triggers a standardized refusal response:
    > *"I am a facts-only assistant and cannot provide investment advice or compare scheme returns. For official information, please visit [AMFI India](https://www.amfiindia.com) or [SEBI](https://www.sebi.gov.in)."*

### 3.5 API Backend (FastAPI / Express)
* Exposes clean, stateless REST API endpoints:
  - `GET /api/schemes`: Returns a list of schemes supported by the system.
  - `POST /api/chat`: Takes a user query and returns a structured JSON response.
* API response schema:
  ```json
  {
    "answer": "The exit load for the SBI Small & Midcap Fund is 1% if redeemed within 1 year from the date of allotment. No exit load is charged after 1 year.",
    "source_url": "https://groww.in/mutual-funds/sbi-small-midcap-fund-direct-growth",
    "last_updated": "2026-05-30",
    "is_refusal": false
  }
  ```

### 3.6 Frontend UI (HTML/JS/CSS or React)
* **Design Philosophy**: High-fidelity, modern dark mode/glassmorphism UI that feels premium and clean, aligned with Groww's design patterns.
* **Components**:
  - **Disclaimer Banner**: A sticky, prominent top/bottom banner stating `"Facts-only. No investment advice."`
  - **Welcome Message**: Clearly explains the assistant's scope.
  - **Quick-Start Example Chips**: Three clickable chips with common factual questions (e.g., *"What is the lock-in period for ELSS?"*).
  - **Chat Log**: Displays assistant responses with clearly formatted citation cards and the "Last updated" date.
  - **Input Box**: Disable inputs or warn when sensitive data patterns (PAN, Aadhaar, phone numbers) are entered.

### 3.7 Scheduler Component (GitHub Actions)
* **Automation Mechanism**:
  - Implemented as a GitHub Actions workflow (`.github/workflows/ingestion_scheduler.yml`).
  - Triggered automatically via a `schedule` event using POSIX cron syntax.
* **Schedule Specification**:
  - Daily execution at **10:30 AM IST** (which corresponds to **05:00 AM UTC**).
  - Cron expression: `0 5 * * *`.
* **Execution Workflow**:
  1. **Trigger**: Cron schedule fires at 05:00 UTC.
  2. **Environment Setup**: Provisions a runner (e.g., `ubuntu-latest`), checkouts code, and sets up Python environment with cached dependencies.
  3. **Ingestion Execution**: Runs the ingestion script `backend/app/ingestion.py` to check for new factsheets, download them from the whitelisted URLs, chunk them, and compute embeddings.
  4. **Database Sync/Artifact Commit**: Commits the updated local Vector Database index (e.g., ChromaDB/FAISS directory) back to the repo (if tracking in Git) or pushes the updated vectors to a cloud-hosted vector database.

---

## 4. End-to-End Data Flow

The following sequence diagram outlines the request-response lifecycle:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as Frontend UI
    participant API as Backend API
    participant DB as Vector Database
    participant LLM as LLM Engine

    User->>UI: Enter query (e.g., "What is the exit load for SBI Small & Midcap?")
    UI->>UI: Client-side validation (PII check)
    UI->>API: POST /api/chat { "query": "..." }
    API->>API: Input Guardrail (Check for advisory keywords)
    
    alt Query is Advisory or Outside Scope
        API-->>UI: Return Refusal Response (with SEBI/AMFI links)
        UI-->>User: Display polite refusal message
    else Query is Factual
        API->>DB: Query embeddings with Metadata filter (scheme: SBI Small & Midcap)
        DB-->>API: Return Top-K context chunks with Source URLs & Timestamps
        API->>LLM: Send system instructions + Context Chunks + User Query
        LLM->>LLM: Formulate answer (max 3 sentences + citation link)
        LLM-->>API: Return Answer + Citation
        API->>API: Output Validation (Ensure length & single link)
        API-->>UI: Return JSON Response
        UI-->>User: Render formatted answer + Citation link + Last Updated footer
    end
```

---

## 5. Security, Privacy & Compliance Measures

| Category | Policy / Constraint | Technical Implementation |
| :--- | :--- | :--- |
| **Privacy (PII)** | Zero storage or transmission of personal info. | RegEx filtering on the client and server side to block PAN, Aadhaar, email addresses, and phone numbers before querying database. |
| **Compliance** | No investment recommendations or returns calculations. | System prompts strictly restrict generation to static facts. If the query asks for projections (e.g., "How much will I get in 5 years?"), fallback refusal is triggered. |
| **Data Integrity** | Avoid stale or incorrect information. | Every chunk retains a `last_updated` attribute. The generation engine displays the latest date found in the retrieved context. |
| **No Aggregators** | Exclude third-party advice. | Ingestion URL whitelist restricted to AMC domain, `sebi.gov.in`, and `amfiindia.com`. |

---

## 6. Proposed Technology Stack

- **Frontend**: Single Page Application using **React (Vite)** or Vanilla HTML5/JS, styled with a modern Tailwind or custom CSS theme.
- **Backend**: **Python (FastAPI)** for high-performance async capabilities and native compatibility with AI libraries.
- **RAG Orchestration**: **LangChain** or **LlamaIndex** for managing retrieval and prompt formatting.
- **Database**: **Chroma** (local vector store for development) or **FAISS** index files.
- **LLM Provider**: **Groq** (hosting high-performance open models like Llama 3 for extremely low-latency generation).
- **Embedding Model**: **BGE Model** (e.g., `BAAI/bge-large-en-v1.5` or similar BGE series model optimized for factual documents).
