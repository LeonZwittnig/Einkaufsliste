import { useState } from 'react';
import type { SortMode } from '../lib/types';
import { Sheet } from './Sheet';

export const SORT_LABELS: Record<SortMode, string> = {
  order: 'Reihenfolge',
  store: 'Nach Geschäft',
  expiry: 'Nach Ablaufdatum',
};

interface Props {
  mode: SortMode;
  onChange(mode: SortMode): void;
}

export function SortMenu({ mode, onChange }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="sort-btn" aria-label="Sortierung" onClick={() => setOpen(true)}>
        Sortierung ▾
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Sortierung">
        <div className="menu" role="radiogroup" aria-label="Sortierung">
          {(Object.keys(SORT_LABELS) as SortMode[]).map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={m === mode}
              className="menu-item"
              onClick={() => {
                onChange(m);
                setOpen(false);
              }}
            >
              {m === mode ? '✓ ' : '\u2003'}
              {SORT_LABELS[m]}
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}
