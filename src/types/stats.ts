import { z } from 'zod';

export const StatItemSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
});

export type StatItem = z.infer<typeof StatItemSchema>;

