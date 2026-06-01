export interface Scheme {
  id: string;
  name: string;
  description?: string;
  exitLoad?: string;
  minSIP?: string;
  expenseRatio?: string;
  lockIn?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  footerText?: string;
  isRefusal?: boolean;
  sourceUrl?: string;
  lastUpdated?: string;
  timestamp: string;
}

export interface ChatAPIResponse {
  answer: string;
  source_url: string;
  is_refusal: boolean;
  last_updated: string;
}
