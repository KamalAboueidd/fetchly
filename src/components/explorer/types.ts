export interface ExplorerApiItem {
  id: string;
  name: string;
  category: string;
  description?: string | null;
  host?: string | null;
  auth: string;
  method?: string | null;
  cors_expected: boolean | null;
  free_limit: string | null;
  rateLimitRequests?: number | null;
  rateLimitWindow?: string | null;
  dailyQuota?: number | null;
  monthlyQuota?: number | null;
  quotaResetWindow?: string | null;
  cacheTtlSeconds?: number | null;
  cacheExpiry?: string | null;
  rateLimitSourceUrl?: string | null;
  lastVerifiedAt?: string | null;
  rateLimitScope?: string | null;
  rateLimitNote?: string | null;
  note: string | null;
  test_url: string | null;
  docs: string | null;
  collections: string[];
  status: string | null;
  key_type?: string | null;
  key_in?: string | null;
  key_name?: string | null;
  key_signup_url?: string | null;
  key_card_required?: boolean | null;
  headers?: Record<string, any>;
}

export interface ExplorerGroupItem {
  id: string;
  name: string;
  count: number;
  apiIds: string[];
}

export interface ExplorerProps {
  collections: ExplorerGroupItem[];
  categories: ExplorerGroupItem[];
  apis: Record<string, ExplorerApiItem>;
  totalApis: number;
  totalCollections: number;
  totalCategories: number;
  explorerTryItReady?: boolean;
  initialApiId?: string | null;
}
