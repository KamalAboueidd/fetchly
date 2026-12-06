export interface AssistantRecommendation {
  id: string;
  name: string;
  category: string;
  auth: 'none' | 'key' | 'service';
  cors_expected: boolean;
  docs: string | null;
  free_limit: string;
  note: string;
  reason: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
  thought?: string;
  recommendations?: AssistantRecommendation[];
  isStreaming?: boolean;
  error?: string;
}

export type AssistantStreamEvent =
  | { type: 'thought'; delta: string }
  | { type: 'text'; delta: string }
  | { type: 'recs_pending' }
  | { type: 'recs'; items: AssistantRecommendation[] }
  | { type: 'error'; code: string }
  | { type: 'done' };
