import type { ProductStats } from './types';

export type { ProductStats };

export function productKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

type Entry = { name: string; count: number };

function byCountThenName(a: Entry, b: Entry): number {
  return b.count - a.count || a.name.localeCompare(b.name, 'de');
}

export function suggestProducts(stats: ProductStats, query: string, limit = 6): string[] {
  const q = productKey(query);
  if (!q) return [];
  const starts: Entry[] = [];
  const contains: Entry[] = [];
  for (const entry of Object.values(stats)) {
    const n = productKey(entry.name);
    if (n.startsWith(q)) starts.push(entry);
    else if (n.includes(q)) contains.push(entry);
  }
  return [...starts.sort(byCountThenName), ...contains.sort(byCountThenName)]
    .slice(0, limit)
    .map((e) => e.name);
}

export function topProducts(stats: ProductStats, limit = 8): string[] {
  return Object.values(stats)
    .sort(byCountThenName)
    .slice(0, limit)
    .map((e) => e.name);
}
