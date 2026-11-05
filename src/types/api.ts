import { z } from 'zod';

export const ApiEntrySchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  description: z.string(),
  host: z.string(),
  test_url: z.string().url(),
  auth: z.string(),
  cors: z.boolean(),
  headers: z.record(z.string(), z.string()).default({}),
  collections: z.array(z.string()).default([]),
  cors_expected: z.boolean().optional(),
  free_limit: z.string().optional(),
  note: z.string().optional(),
});

export const ApisListSchema = z.array(ApiEntrySchema);

export type ApiEntry = z.infer<typeof ApiEntrySchema>;
