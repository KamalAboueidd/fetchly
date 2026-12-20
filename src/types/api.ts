import { z } from 'zod';

export const ApiEntrySchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  description: z.string().optional(),
  host: z.string().optional(),
  test_url: z.string().nullable().optional(),
  auth: z.string(),
  cors: z.boolean().optional(),
  headers: z.record(z.string(), z.any()).default({}),
  collections: z.array(z.string()).default([]),
  cors_expected: z.boolean().optional(),
  free_limit: z.string().nullable().optional(),
  rateLimitRequests: z.number().positive().nullable().optional(),
  rateLimitWindow: z.string().nullable().optional(),
  dailyQuota: z.number().positive().nullable().optional(),
  monthlyQuota: z.number().positive().nullable().optional(),
  quotaResetWindow: z.string().nullable().optional(),
  cacheTtlSeconds: z.number().positive().nullable().optional(),
  cacheExpiry: z.string().nullable().optional(),
  rateLimitSourceUrl: z.string().url().nullable().optional(),
  lastVerifiedAt: z.string().nullable().optional(),
  rateLimitScope: z.string().nullable().optional(),
  rateLimitNote: z.string().nullable().optional(),
  note: z.string().optional(),
  testable: z.boolean().optional(),
  method: z.string().optional(),
  docs: z.string().nullable().optional(),
  confidence: z.string().optional(),
  body: z.any().optional(),
  status: z.string().optional(),
  last_checked: z.any().optional(),
  key_in: z.string().optional(),
  key_name: z.string().optional(),
  key_signup_url: z.string().optional(),
  key_card_required: z.any().optional(),
});

export const ApisListSchema = z.array(ApiEntrySchema);

export type ApiEntry = z.infer<typeof ApiEntrySchema>;
