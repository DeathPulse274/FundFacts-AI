import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// List of whitelisted schemes for sidebar or basic API lookup
app.get("/api/schemes", (req, res) => {
  res.json([
    { id: "sbi-small-cap", name: "SBI Small Cap Fund" },
    { id: "sbi-nifty-next-50", name: "SBI Nifty Next 50 Index Fund" },
    { id: "sbi-childrens-benefit", name: "SBI Children's Benefit Fund Investment Plan" },
    { id: "sbi-gold-fund", name: "SBI Gold Fund" }
  ]);
});

// Lazy SDK Initialization
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is not configured.");
    }
    geminiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return geminiClient;
}

// System instructions that enforce strict facts-only compliance and block investment advice
const SYSTEM_INSTRUCTION = `You are "SBI Mutual Fund FAQ Assistant" (codename: FundFacts AI), an official, facts-only verified retrieval assistant.
Your job is to answer factual questions about SBI Mutual Fund schemes based exclusively on official documents and factsheets.

Whitelisted Schemes under your scope:
1. SBI Small Cap Fund: An equity small-cap scheme. Exit Load: 1% if redeemed within 1 year, nil after 1 year. Minimum SIP: Rs 500. Under management of Srinivasan. Expense ratio: 1.63% regular, 0.69% direct. No lock-in.
2. SBI Nifty Next 50 Index Fund: An index tracking fund. Exit Load: Nil (0%). Minimum SIP: Rs 500. Expense ratio: 0.32% regular, 0.15% direct. No lock-in.
3. SBI Children's Benefit Fund Investment Plan: Child-focused investment program. LOCK-IN period: 5 years or till the child attains majority, whichever is earlier. Exit load: Nil. Minimum SIP: Rs 500. Expense ratio: 1.81% regular, 0.85% direct.
4. SBI Gold Fund: A gold ETF fund of fund. Exit load: 1% if redeemed within 1 year, nil after 1 year. Minimum SIP: Rs 500. Expense ratio: 0.51% regular, 0.15% direct. No lock-in.

STRICT COMPLIANCE DIRECTIVES:
1. You are strictly forbidden from providing any investment advice, recommendations, financial planning, or comparisons of schemes (e.g., "which fund is better", "should I buy small cap").
2. Do NOT calculate or project hypothetical future returns.
3. If asked about comparisons, subjective ratings, or investment advice, politely state: "Calculations, comparative advice, and financial planning are blocked to enforce facts-only compliance."
4. Answer factual requests concisely, using official parameters and data.
5. In your answers, use markdown. Format references beautifully, e.g., "[1] Scheme Information Document".
6. Do NOT invent or make up facts. Stick strictly to the whitelisted data scope or live web search verified facts about SBI Mutual Fund.

Current date: 2026-05-30. Matches AMC reports up to May 2026.`;

// API Chat endpoint
app.post("/api/chat", async (req, res) => {
  const { query } = req.body;
  if (!query) {
    return res.status(400).json({ error: "Query is required" });
  }

  // Dual validation: Backend check for PII before processing
  const piiPatterns = {
    'PAN Card': /\b[a-zA-Z]{5}[0-9]{4}[a-zA-Z]{1}\b/,
    'Aadhaar Number': /\b\d{4}\s\d{4}\s\d{4}\b|\b\d{12}\b/,
    'Phone Number': /\b\d{10}\b|\+91\s?\d{10}/,
    'Email Address': /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/
  };

  for (const [key, regex] of Object.entries(piiPatterns)) {
    if (regex.test(query)) {
      return res.status(400).json({ 
        error: `Submission blocked: Personal detail (${key}) detected on the server layer. For your safety, the chat transaction was immediately terminated.` 
      });
    }
  }

  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("GEMINI_API_KEY is missing. Utilizing local high-fidelity compliance fallbacks.");
      const lower = query.toLowerCase();
      let answer = "I can answer factual questions about SBI Mutual Fund schemes. For full dynamic AI responses with web grounding, please define the `GEMINI_API_KEY` in the secrets panel.";
      let source_url = "https://www.sbimf.com/";
      let is_refusal = false;

      if (lower.includes("lock-in") && (lower.includes("children") || lower.includes("benefit"))) {
        answer = "The SBI Children's Benefit Fund Investment Plan has a lock-in period of 5 years or till the child attains majority, whichever is earlier. [1] This lock-in period applies immediately upon allotment of units. Last updated: 2026-05-30.";
        source_url = "https://www.sbimf.com/en-us/offer-document-sid-kim";
      } else if (lower.includes("exit load") && lower.includes("small")) {
        answer = "The SBI Small Cap Fund exit load is 1% if units are redeemed or switched-out within 1 year (365 days) from the date of allotment. [1] Nil exit load is applicable for redemptions made after 1 year. Last updated: 2026-05-30.";
        source_url = "https://www.sbimf.com/en-us/equity-schemes/sbi-small-cap-fund";
      } else if (lower.includes("exit load") && (lower.includes("next 50") || lower.includes("index"))) {
        answer = "The SBI Nifty Next 50 Index Fund has Nil (0.00%) exit load. [1] No charges apply to any redemption or switch transactions under this scheme. Last updated: 2026-05-30.";
        source_url = "https://www.sbimf.com/en-us/other-schemes/sbi-nifty-next-50-index-fund";
      } else if (lower.includes("sip") && (lower.includes("next 50") || lower.includes("index"))) {
        answer = "The minimum monthly SIP (Systematic Investment Plan) amount for the SBI Nifty Next 50 Index Fund is ₹500 [1] with a minimum frequency count of 6 cycles. Last updated: 2026-05-30.";
        source_url = "https://www.sbimf.com/en-us/other-schemes/sbi-nifty-next-50-index-fund";
      } else if (lower.includes("exit load") && lower.includes("gold")) {
        answer = "The SBI Gold Fund exit load is 1.00% if redeemed or switched out on or before 1 year from the date of allotment. [1] Nil exit load applies for switch-out or redemption after 1 year. Last updated: 2026-05-30.";
        source_url = "https://www.sbimf.com/en-us/other-schemes/sbi-gold-fund";
      } else if (lower.includes("advice") || lower.includes("which is better") || lower.includes("recommend") || lower.includes("plan")) {
        answer = "Calculations, comparative advice, and financial planning are blocked to enforce facts-only compliance.";
        is_refusal = true;
      }

      return res.json({
        answer,
        source_url,
        is_refusal,
        last_updated: "2026-05-30"
      });
    }

    // Call real Gemini API
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: query,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }] // Activate Search Grounding for real-time compliance validation
      }
    });

    const answer = response.text || "No response received from the retrieval engine.";

    // Parse Grounding Metadata
    const metadata = response.candidates?.[0]?.groundingMetadata;
    const chunks = metadata?.groundingChunks;
    let source_url = "";
    if (chunks && chunks.length > 0) {
      for (const chunk of chunks) {
        if (chunk.web?.uri) {
          const uri = chunk.web.uri;
          // Prefer official portals
          if (uri.includes("sbimf.com") || uri.includes("amfiindia.com")) {
            source_url = uri;
            break;
          }
        }
      }
      if (!source_url && chunks[0].web?.uri) {
        source_url = chunks[0].web.uri;
      }
    }

    if (!source_url) {
      // Re-examine body text markup links
      const linkMatch = answer.match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
      if (linkMatch && linkMatch[2]) {
        source_url = linkMatch[2];
      }
    }

    // Secondary fallback based on query terms
    if (!source_url) {
      if (query.toLowerCase().includes("children")) {
        source_url = "https://www.sbimf.com/en-us/offer-document-sid-kim";
      } else if (query.toLowerCase().includes("small")) {
        source_url = "https://www.sbimf.com/en-us/equity-schemes/sbi-small-cap-fund";
      } else if (query.toLowerCase().includes("next") || query.toLowerCase().includes("nifty")) {
        source_url = "https://www.sbimf.com/en-us/other-schemes/sbi-nifty-next-50-index-fund";
      } else if (query.toLowerCase().includes("gold")) {
        source_url = "https://www.sbimf.com/en-us/other-schemes/sbi-gold-fund";
      } else {
        source_url = "https://www.sbimf.com/";
      }
    }

    // Detect if model refused or cited custom rules limits
    const refusalWords = [
      "blocked to enforce", 
      "investment advice", 
      "financial planning", 
      "comparative advice", 
      "cannot recommend", 
      "rather block", 
      "compliance block"
    ];
    const is_refusal = refusalWords.some(kw => answer.toLowerCase().includes(kw)) || 
                       (answer.toLowerCase().includes("cannot provide") && answer.toLowerCase().includes("advice"));

    return res.json({
      answer,
      source_url,
      is_refusal,
      last_updated: "2026-05-30"
    });

  } catch (err: any) {
    console.error("Gemini endpoint error:", err);
    return res.status(500).json({ 
      error: "An internal retrieval error occurred. Please verify your connection status and configurations." 
    });
  }
});

// Configure Vite or simple static assets server
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FundFacts AI running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();
