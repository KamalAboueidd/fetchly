import type { ExplorerApiItem } from './types';

/**
 * Normalizes search text by folding case (e.g. M == m), stripping diacritics,
 * and removing all punctuation/separator symbols (-, _, ., /, :, &, spaces, etc.).
 */
export function normalizeExplorerSearchText(str: string): string {
  return (str || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

/**
 * Matches an API catalog item against a user search query,
 * ignoring case and punctuation/separator differences.
 */
export function matchesExplorerSearch(api: ExplorerApiItem, query: string): boolean {
  const rawQ = (query || '').trim();
  if (!rawQ) return true;

  const normQ = normalizeExplorerSearchText(rawQ);
  if (!normQ) return true;

  const nameNorm = normalizeExplorerSearchText(api.name);
  const idNorm = normalizeExplorerSearchText(api.id);
  const catNorm = normalizeExplorerSearchText(api.category || '');
  const noteNorm = api.note ? normalizeExplorerSearchText(api.note) : '';

  const directMatch =
    nameNorm.includes(normQ) ||
    idNorm.includes(normQ) ||
    catNorm.includes(normQ) ||
    (api.collections && api.collections.some((col) => normalizeExplorerSearchText(col).includes(normQ))) ||
    (normQ.length >= 3 && noteNorm.includes(normQ));

  if (directMatch) return true;

  const words = rawQ.split(/\s+/).map(normalizeExplorerSearchText).filter(Boolean);
  if (words.length > 1) {
    const normFull = normalizeExplorerSearchText(`${api.name} ${api.id} ${api.category || ''} ${api.note || ''}`);
    return words.every((w) => normFull.includes(w));
  }

  return false;
}
