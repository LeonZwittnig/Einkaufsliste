import type { Item, Section, SortMode } from './types';

const NO_STORE = 'Ohne Geschäft';

const byNewest = (a: Item, b: Item) => b.createdAt - a.createdAt;

const byExpiry = (a: Item, b: Item) => {
  if (a.validTo && b.validTo) {
    if (a.validTo !== b.validTo) return a.validTo < b.validTo ? -1 : 1;
    return byNewest(a, b);
  }
  if (a.validTo) return -1;
  if (b.validTo) return 1;
  return byNewest(a, b);
};

function starredFirst(items: Item[], cmp: (a: Item, b: Item) => number): Item[] {
  const sorted = [...items].sort(cmp);
  return [...sorted.filter((i) => i.starred), ...sorted.filter((i) => !i.starred)];
}

export function arrangeItems(
  items: Item[],
  mode: SortMode,
  storeFilter: string | null,
): { open: Section[]; done: Item[] } {
  const visible = storeFilter === null ? items : items.filter((i) => i.store === storeFilter);
  const done = visible
    .filter((i) => i.checked)
    .sort((a, b) => (b.checkedAt ?? 0) - (a.checkedAt ?? 0));
  const open = visible.filter((i) => !i.checked);
  if (open.length === 0) return { open: [], done };

  if (mode === 'store') {
    const groups = new Map<string, Item[]>();
    for (const i of open) {
      const key = i.store ?? NO_STORE;
      const g = groups.get(key);
      if (g) g.push(i);
      else groups.set(key, [i]);
    }
    const sections = [...groups.entries()]
      .sort(([a], [b]) => {
        if (a === NO_STORE) return 1;
        if (b === NO_STORE) return -1;
        return a.localeCompare(b, 'de');
      })
      .map(([title, list]) => ({ title, items: starredFirst(list, byNewest) }));
    return { open: sections, done };
  }

  const cmp = mode === 'expiry' ? byExpiry : byNewest;
  return { open: [{ title: null, items: starredFirst(open, cmp) }], done };
}

export function storesInUse(items: Item[]): string[] {
  const set = new Set<string>();
  for (const i of items) if (!i.checked && i.store) set.add(i.store);
  return [...set].sort((a, b) => a.localeCompare(b, 'de'));
}
