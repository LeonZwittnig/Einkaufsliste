import { useSyncExternalStore } from 'react';
import { ACCENTS, MODE_LABELS, getTheme, setTheme, subscribeTheme, type ThemeMode } from '../lib/theme';
import { Sheet } from './Sheet';

interface Props {
  open: boolean;
  onClose(): void;
}

export function ThemeSheet({ open, onClose }: Props) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme);
  return (
    <Sheet open={open} onClose={onClose} title="Design">
      <div className="form theme-form">
        <span className="field-label">Farbe</span>
        <div className="theme-grid" role="radiogroup" aria-label="Farbe">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={a.id === theme.accent}
              className={'theme-swatch' + (a.id === theme.accent ? ' selected' : '')}
              onClick={() => setTheme({ ...theme, accent: a.id })}
            >
              <span className="theme-dot" style={{ background: a.value }} aria-hidden="true" />
              <span className="theme-name">{a.name}</span>
            </button>
          ))}
        </div>
        <span className="field-label">Darstellung</span>
        <div className="segmented" role="radiogroup" aria-label="Darstellung">
          {(Object.keys(MODE_LABELS) as ThemeMode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={m === theme.mode}
              className={'segment' + (m === theme.mode ? ' selected' : '')}
              onClick={() => setTheme({ ...theme, mode: m })}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
