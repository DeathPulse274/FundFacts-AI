# Phase-Wise Implementation Plan: Mutual Fund Facts-Only FAQ Assistant

This document outlines the step-by-step implementation plan for building the Mutual Fund FAQ Assistant. The implementation is divided into **7 distinct phases**, designed to go from raw document curation to a fully integrated, compliant, and highly polished web application.

---

## Reference Setup Details
* **Selected AMC**: SBI Mutual Fund
* **Selected Schemes & Target URLs**:
  1. **SBI Small & Midcap Fund** (Direct Growth): [Groww Link](https://groww.in/mutual-funds/sbi-small-midcap-fund-direct-growth)
  2. **SBI Nifty Next 50 Index Fund** (Direct Growth): [Groww Link](https://groww.in/mutual-funds/sbi-nifty-next-50-index-fund-direct-growth)
  3. **SBI Children's Benefit Fund Investment Plan** (Direct Growth): [Groww Link](https://groww.in/mutual-funds/sbi-children's-fund-investment-plan-direct-growth)
  4. **SBI Gold Fund** (Direct Growth): [Groww Link](https://groww.in/mutual-funds/sbi-gold-fund-direct-growth)
  5. **SBI Magnum Multiplier Fund** (Direct Growth): [Groww Link](https://groww.in/mutual-funds/sbi-magnum-multiplier-fund-direct-growth)

---

## Timeline & Phase Overview

| Phase | Title | Main Focus | Estimated Effort |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Corpus Collection & Selection | Curating the whitelist of official URLs and documents. | 1 Day |
| **Phase 2** | Ingestion & Embedding Pipeline | PDF/HTML parsing, chunking, and Vector Database setup. | 2 Days |
| **Phase 3** | Retrieval Engine Implementation | Metadata-filtered semantic and hybrid search logic. | 2 Days |
| **Phase 4** | Backend API & LLM Guardrails | Core REST API and Prompt engineering with refusal checks. | 3 Days |
| **Phase 5** | Frontend Development (UI) | Groww-inspired responsive interface with disclosures. | 2 Days |
| **Phase 6** | E2E Integration & Validation | Compliance testing, PII protection, and edge case audits. | 2 Days |
| **Phase 7** | Deployment & Documentation | Production packaging, setup guides, and project hand-off. | 1 Day |

---

## Detailed Phases

### Phase 1: Corpus Collection & Selection
**Objective**: Gather and organize the exact factsheet, SID, KIM, and FAQ URLs to be used as the single source of truth.

- [ ] **Task 1.1**: Define the whitelist of 15–25 official URLs for the selected SBI Mutual Fund schemes.
  - *Factsheets*: Latest monthly factsheet (e.g., April/May 2026).
  - *Regulatory Docs*: Key Information Memorandums (KIM) and Scheme Information Documents (SID) for the 3 schemes.
  - *Guides*: AMFI / SEBI guides on capital gains, download procedures, and investor rights.
- [ ] **Task 1.2**: Download and store the files in a raw directory `data/raw/` for local ingestion.
- [ ] **Task 1.3**: Map each source file/URL to a schema metadata dictionary.

> [!IMPORTANT]
> Do not include any third-party blogs or aggregator links (e.g., Value Research, Moneycontrol) to ensure 100% compliance with official sources constraint.

---

### Phase 2: Ingestion & Vector DB Setup
**Objective**: Parse raw text, structure metadata, segment files into chunks, and store their vector embeddings.

- [ ] **Task 2.1**: Set up the project directory structure:
  ```text
  ├── backend/
  │   ├── app/
  │   │   ├── main.py          # FastAPI application
  │   │   ├── ingestion.py     # Document parser & vector DB setup
  │   │   ├── retrieval.py     # Search and context building
  │   │   └── guardrails.py    # Refusal & validation logic
  │   └── requirements.txt
  ├── frontend/
  │   ├── index.html
  │   ├── src/
  │   └── package.json
  └── docs/
  ```
- [ ] **Task 2.2**: Implement `ingestion.py` using `PyPDF2`, `pdfplumber`, or `Unstructured` to read PDF files and extract clean text.
- [ ] **Task 2.3**: Segment texts into chunks (e.g., 800 characters with 100-character overlap) keeping tabular structures intact.
- [ ] **Task 2.4**: Attach metadata to each chunk:
  - `scheme_name` (e.g., `sbi-small-midcap`, `sbi-nifty-next-50`, `sbi-childrens-fund`, `sbi-gold`, `sbi-magnum-multiplier`)
  - `source_url` (exact page URL or PDF host link)
  - `last_updated` (date of publication)
- [ ] **Task 2.5**: Generate embeddings (using a BGE embedding model, e.g., `BAAI/bge-large-en-v1.5`) and store them in a local Vector Database (ChromaDB or FAISS).
- [ ] **Task 2.6**: Create a GitHub Actions workflow to schedule daily execution of the ingestion component.
  - Define a workflow file at `.github/workflows/ingestion_scheduler.yml`.
  - Set a cron schedule to trigger daily at **10:30 AM IST** (05:00 AM UTC): `0 5 * * *`.
  - Configure steps to checkout the codebase, set up Python, install dependencies, run the ingestion script (`backend/app/ingestion.py`), and commit/sync the updated vector store indices.

---

### Phase 3: Retrieval Engine Implementation
**Objective**: Build a hybrid search algorithm that resolves user queries against the correct scheme with high precision.

- [ ] **Task 3.1**: Implement a metadata extractor helper that parses user queries for scheme keywords (e.g., "gold" -> `sbi-gold`, "small & midcap" or "small cap" -> `sbi-small-midcap`, "children's benefit" -> `sbi-childrens-fund`).
- [ ] **Task 3.2**: Implement Hybrid Retrieval:
  - Perform semantic similarity search using Vector Database.
  - Perform BM25 keyword matching (crucial for exact numeric metrics like "1%" or "SIP").
  - Merge and rerank the retrieved chunks.
- [ ] **Task 3.3**: Apply strict metadata filtering based on the detected scheme name to prevent context leakage between different funds.

---

### Phase 4: Backend API & LLM Guardrails
**Objective**: Build the REST API endpoints and wrap the LLM query generation in secure input/output guardrails.

- [ ] **Task 4.1**: Set up a **FastAPI** web server with `/api/chat` and `/api/schemes` endpoints.
- [ ] **Task 4.2**: Design the System Prompt for the LLM:
  - Instruct the model to strictly behave as an objective FAQ assistant.
  - Restrict answers to a maximum of **3 sentences**.
  - Mandate exactly **one citation link** referencing the source URL.
  - Enforce a footer format: `"Last updated from sources: <date>"`.
- [ ] **Task 4.3**: Implement **Input Guardrails**:
  - Detect advisory keywords (e.g., "should I invest", "best returns", "calculate returns").
  - Block queries containing PII signatures (PAN cards, phone numbers, email patterns) using Regex.
- [ ] **Task 4.4**: Implement **Output Guardrails**:
  - Double check that the response contains no recommendation phrases.
  - Validate that the output length is under 3 sentences and contains a single valid citation link.
  - Return a standardized polite refusal if checks fail.

---

### Phase 5: Frontend Development
**Objective**: Design and build a visually stunning, responsive, Groww-style UI with mandatory disclaimers and examples.

- [ ] **Task 5.1**: Build the UI using **React (Vite)** or HTML/JS, styled with Vanilla CSS or Tailwind.
- [ ] **Task 5.2**: Implement the visual layout elements:
  - **Sticky Header/Banner**: Display `"Facts-only. No investment advice."` in bold contrast styling.
  - **Welcome Modal/Card**: Outline the assistant's capabilities and limitations.
  - **Quick Action Chips**: Include 3 clickable preset queries:
    1. *"What is the exit load for SBI Small & Midcap Fund?"*
    2. *"What is the minimum SIP amount for SBI Nifty Next 50 Index Fund?"*
    3. *"Is there a lock-in period for SBI Children's Benefit Fund Investment Plan?"*
- [ ] **Task 5.3**: Build the **Chat Conversation Log**:
  - Render message bubbles with clean typography.
  - Display citations in interactive card modules.
  - Append the "Last updated from sources" footer on each assistant message bubble.

---

### Phase 6: Integration, Testing & Compliance Validation
**Objective**: Connect Frontend and Backend, run end-to-end user tests, and verify complete compliance with guidelines.

- [ ] **Task 6.1**: Hook up the frontend inputs to the `/api/chat` endpoint and verify streaming or async message states.
- [ ] **Task 6.2**: Run **Automated/Manual Compliance Testing**:
  - Test *Advisory Refusal*: Send query *"Should I invest in SBI Gold Fund?"* -> Validate response matches polite refusal and includes AMFI link.
  - Test *PII Block*: Send query *"Here is my PAN AAAP1234D, what is my balance?"* -> Validate the backend blocks it with a security message.
  - Test *Factual Accuracy*: Send queries about expense ratios, minimum SIP amounts, and lock-in periods -> Verify response matches the ingested factsheet.
- [ ] **Task 6.3**: Verify citation formatting and ensure exactly one URL is outputted per response.

---

### Phase 7: Deployment & Documentation
**Objective**: Package the application and document the steps required to configure, deploy, and update the corpus.

- [ ] **Task 7.1**: Write the root-level `README.md` detailing:
  - Installation commands for backend (`pip install -r requirements.txt`) and frontend (`npm install && npm run dev`).
  - Configuration instructions (e.g., setting up Groq API keys and specifying the BGE embedding model).
  - Selected AMC (SBI Mutual Fund) and schemes details.
  - Known limitations.
- [ ] **Task 7.2**: Bundle the application for distribution or local demonstration using a single orchestrator script (e.g., a batch script or docker-compose config).
