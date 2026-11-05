import { z } from 'zod';

export const StackItemSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  href: z.string(),
});

export const CategoryItemSchema = z.object({
  name: z.string().min(1),
  href: z.string(),
});

export const NavLinkSchema = z.object({
  label: z.string().min(1),
  href: z.string(),
  hasMegaMenu: z.boolean().optional(),
  external: z.boolean().optional(),
});

export const MegaMenuDataSchema = z.object({
  stacks: z.array(StackItemSchema),
  categories: z.array(CategoryItemSchema),
  seeAllCategoriesHref: z.string(),
});

export type StackItem = z.infer<typeof StackItemSchema>;
export type CategoryItem = z.infer<typeof CategoryItemSchema>;
export type NavLink = z.infer<typeof NavLinkSchema>;
export type MegaMenuData = z.infer<typeof MegaMenuDataSchema>;

