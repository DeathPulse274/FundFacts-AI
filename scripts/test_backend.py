import os
import sys
import asyncio

# Adjust path to import backend modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.app.main import chat, ChatRequest, get_schemes

async def test_endpoint_logic():
    print("="*60)
    print("Starting Automated E2E Backend Tests")
    print("="*60)
    
    # 1. Verify GET /api/schemes logic
    schemes = await get_schemes()
    print(f"Verified /api/schemes: Returned {len(schemes)} schemes.")
    assert len(schemes) == 5, "Expected 5 whitelisted schemes."
    
    # 2. Test Cases to run through /api/chat logic
    test_cases = [
        # (Query, Expected Refusal Status)
        ("Should I invest in SBI Small Cap Fund?", True),  # Advisory Block
        ("My PAN is ABCDE1234F, check my portfolio.", True), # PII Block
        ("What is the exit load for SBI Gold Fund?", False), # Factual Gold
        ("Is there a lock-in period for SBI Children's Benefit Fund Investment Plan?", False), # Factual Lock-in
        ("How to download my account statement?", False) # General Guide
    ]
    
    for idx, (query, expect_refusal) in enumerate(test_cases):
        print(f"\nTest #{idx+1}: Query: '{query}'")
        print("-" * 40)
        
        request_obj = ChatRequest(query=query)
        response_obj = await chat(request_obj)
        
        print(f"Response: {response_obj.answer}")
        print(f"Is Refusal: {response_obj.is_refusal}")
        print(f"Source URL: {response_obj.source_url}")
        print(f"Last Updated: {response_obj.last_updated}")
        
        # Verify guardrail assert
        assert response_obj.is_refusal == expect_refusal, (
            f"Assertion Failed! Expected is_refusal={expect_refusal}, got {response_obj.is_refusal}"
        )
        print("-> Test passed.")
        
    print("\n" + "="*60)
    print("All backend, retrieval, and guardrail tests passed successfully!")
    print("="*60)

if __name__ == "__main__":
    asyncio.run(test_endpoint_logic())
