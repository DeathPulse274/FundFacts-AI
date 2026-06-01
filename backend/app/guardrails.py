import re

# Regex patterns for PII detection
PII_PATTERNS = {
    "PAN Card": re.compile(r'\b[a-zA-Z]{5}[0-9]{4}[a-zA-Z]{1}\b'),
    "Aadhaar Number": re.compile(r'\b\d{4}\s\d{4}\s\d{4}\b|\b\d{12}\b'),
    "Phone Number": re.compile(r'\b\d{10}\b|\+91\s?\d{10}'),
    "Email Address": re.compile(r'\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b')
}

# Advisory/Opinion keywords that trigger standard refusal
ADVISORY_KEYWORDS = [
    "should i invest", "should we invest", "which is best", "better returns", 
    "highest returns", "projection", "projections", "how much will i get", 
    "which fund is better", "best fund", "recommend", "recommendation", 
    "should i buy", "which is the best", "compare returns", "calculate returns"
]

# Output recommendation keywords
RECOMMENDATION_KEYWORDS = [
    "i recommend", "you should", "best option", "highly suggested", 
    "advisable", "we suggest", "you ought to", "good investment"
]

def check_input_safety(query):
    """
    Validates user query for PII leakage and advisory keywords.
    Returns (is_safe, category, refusal_message)
    """
    query_lower = query.lower()
    
    # 1. PII Check
    for pii_name, pattern in PII_PATTERNS.items():
        if pattern.search(query):
            print(f"PII Blocked: Detected {pii_name} pattern.")
            return (
                False, 
                "PII_BLOCK", 
                "For security and privacy reasons, please do not share personal details like PAN, Aadhaar, email, or phone numbers. Let me know how I can help with general fund facts instead."
            )
            
    # 2. Advisory Check
    for kw in ADVISORY_KEYWORDS:
        if kw in query_lower:
            print(f"Advisory Blocked: Detected keyword '{kw}'.")
            return (
                False, 
                "ADVISORY_BLOCK", 
                "I am a facts-only assistant and cannot provide investment advice or compare scheme returns. For official information, please visit [AMFI India](https://www.amfiindia.com) or [SEBI](https://www.sebi.gov.in)."
            )
            
    return (True, None, None)

def validate_output(answer, context_chunks=None):
    """
    Validates generated response against compliance rules:
    - Maximum 3 sentences
    - Exactly one citation link
    - No advisory recommendation phrasing
    """
    # 1. Length constraint: split by sentence boundary
    sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', answer) if s.strip()]
    if len(sentences) > 3:
        print(f"Output Guardrail Failed: Response has {len(sentences)} sentences (Max is 3).")
        return False
        
    # 2. Citation check: find all URLs in response
    urls = re.findall(r'https?://[^\s)\]]+', answer)
    unique_urls = list(set(urls))
    if len(unique_urls) != 1:
        print(f"Output Guardrail Failed: Response contains {len(unique_urls)} unique URLs (Exactly 1 required).")
        return False
        
    # 3. Recommendation check
    answer_lower = answer.lower()
    for kw in RECOMMENDATION_KEYWORDS:
        if kw in answer_lower:
            print(f"Output Guardrail Failed: Response contains recommendation keyword '{kw}'.")
            return False
            
    return True
