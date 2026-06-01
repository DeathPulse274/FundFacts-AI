# Project Context: Mutual Fund FAQ Assistant (Facts-Only Q&A)

## Overview
The objective of this project is to build a **facts-only FAQ assistant** for mutual fund schemes, using **Groww** as the reference product context. The assistant will answer objective, verifiable queries related to mutual funds by retrieving information exclusively from official public sources, such as AMC (Asset Management Company) websites, AMFI (Association of Mutual Funds in India), and SEBI (Securities and Exchange Board of India).

The system must strictly avoid providing investment advice, opinions, or recommendations. Every response must include a single, clear source link and adhere to defined constraints around clarity, accuracy, and compliance.

---

## Objectives
Design and implement a lightweight **Retrieval-Augmented Generation (RAG)**-based assistant that:
1. **Answers Factual Queries**: Responds to objective queries about mutual fund schemes.
2. **Uses a Curated Corpus**: Restricts knowledge access to a curated corpus of official documents.
3. **Provides Concise, Source-Backed Responses**: Ensures transparency and accuracy with direct citations.

---

## Target Users
- **Retail Investors**: Individuals looking to compare mutual fund schemes based on factual metrics.
- **Customer Support & Content Teams**: Internal teams handling repetitive, factual mutual fund queries who need instant, verified answers.

---

## Scope of Work

### 1. Corpus Definition
- **AMC Selection**: Choose a single Asset Management Company (AMC) (e.g., SBI Mutual Fund, HDFC Mutual Fund, ICICI Prudential, etc.).
- **Scheme Selection**: Select **3–5 mutual fund schemes**, ensuring category diversity (e.g., large-cap, flexi-cap, ELSS).
- **Official Public Sources**: Collect **15–25 official URLs**, which must include:
  - Scheme factsheets
  - KIM (Key Information Memorandum)
  - SID (Scheme Information Document)
  - AMC FAQ / Help pages
  - AMFI / SEBI guidance pages
  - Guides on downloading statements and tax documents

### 2. FAQ Assistant Requirements
The assistant must answer facts-only queries including, but not limited to:
- Expense ratio of a scheme
- Exit load details
- Minimum SIP amount
- ELSS lock-in period
- Riskometer classification
- Benchmark index
- Process to download statements or capital gains reports

#### Response Guidelines:
- **Length Constraint**: Each response must be limited to a maximum of **3 sentences**.
- **Citation Constraint**: Each response must include **exactly one citation link** pointing to the official source.
- **Footer Requirement**: Each response must include a footer:  
  `"Last updated from sources: <date>"`

### 3. Refusal Handling
The assistant must refuse non-factual, speculative, or advisory queries such as:
- *"Should I invest in this fund?"*
- *"Which fund is better?"*

#### Refusal Response Guidelines:
- Be polite and clearly worded.
- Reinforce the facts-only limitation.
- Provide a relevant educational link (e.g., AMFI or SEBI resource).

### 4. User Interface (Minimal)
The solution should include a simple, responsive web-based interface featuring:
- A welcome message introducing the assistant.
- Three clickable example questions to guide the user.
- A highly visible disclaimer:  
  `"Facts-only. No investment advice."`

---

## Constraints

### Data and Sources
- Use **only** official public sources (AMC, AMFI, SEBI).
- **Do not** retrieve data from or link to third-party blogs, forums, or aggregator websites.

### Privacy and Security
- Strictly **do not** collect, store, or process sensitive personal identifiable information (PII) or credentials:
  - PAN or Aadhaar numbers
  - Account numbers
  - OTPs
  - Email addresses or phone numbers

### Content Restrictions
- **No investment advice or recommendations**: Do not suggest, endorse, or recommend any funds.
- **No performance comparisons or return calculations**: For performance-related queries, do not calculate hypothetical returns. Instead, provide a direct link to the official factsheet.

### Transparency
- Responses must be short, factual, and easily verifiable.
- Every answer must include a single, valid source link and the last updated date.

---

## Expected Deliverables
1. **README Document**:
   - Setup and installation instructions.
   - Selected AMC and schemes detail.
   - Architecture overview (RAG approach).
   - Known limitations.
2. **Disclaimer Snippet**:
   - `"Facts-only. No investment advice."` prominently displayed.
3. **Working FAQ Assistant**:
   - Codebase for RAG pipeline (backend) and minimal UI (frontend).

---

## Success Criteria
- **Accurate Retrieval**: Correctly fetches details like expense ratios, load structures, and lock-in periods.
- **Strict Compliance**: Zero instances of offering investment recommendations or opinions.
- **Consistent Citations**: 100% of factual responses have a single, verifiable official citation link.
- **Polite Refusals**: Successfully rejects subjective/advisory queries and directs users to educational resources.
- **Clean User Experience**: User-friendly, fast, and simple interface with clear disclosures.
