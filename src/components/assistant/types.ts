export interface Recommendation {
  id: string;
  name: string;
  category: string;
  auth: string;
  cors_expected: string;
  docs: string;
  reason: string;
  start_steps: string[];
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
  recommendations?: Recommendation[];
  follow_ups?: string[];
  usage_note?: string;
  error?: string;
}

export interface AssistantApiResponse {
  answer: string;
  recommendations?: Recommendation[];
  follow_ups?: string[];
  usage_note?: string;
  error?: string;
  retryAfter?: number;
}

