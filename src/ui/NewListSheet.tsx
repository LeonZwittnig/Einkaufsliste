import { useState } from 'react';
import { Sheet } from './Sheet';

export const EMOJIS = ['🛒', '🏠', '🎉', '🥦', '🧴', '🍷', '🎄', '🐶'];
export const COLORS: { name: string; value: string }[] = [
  { name: 'Blau', value: '#2563eb' },
  { name: 'Grün', value: '#16a34a' },
  { name: 'Orange', value: '#ea580c' },
  { name: 'Rot', value: '#dc2626' },
  { name: 'Lila', value: '#7c3aed' },
  { name: 'Grau', value: '#6b7280' },
];

interface Props {
  open: boolean;
  onClose(): void;
  title: string;
  submitLabel: string;
  /** Name-Feld anzeigen (bei „Emoji und Farbe ändern“ nicht) */
  withName?: boolean;
  /** Emoji- und Farbauswahl anzeigen (bei „Umbenennen“ nicht) */
  withStyle?: boolean;
  initial?: { name: string; emoji: string; color: string };
  onSubmit(v: { name: string; emoji: string; color: string }): Promise<void> | void;
}

export function NewListSheet(props: Props) {
  // Inhalt wird nur bei offenem Sheet gemountet, damit der Zustand beim Öffnen frisch ist.
  return (
    <Sheet open={props.open} onClose={props.onClose} title={props.title}>
      <Form {...props} />
    </Sheet>
  );
}

function Form({ initial, withName = true, withStyle = true, submitLabel, onSubmit, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [emoji, setEmoji] = useState(initial?.emoji ?? EMOJIS[0]);
  const [color, setColor] = useState(initial?.color ?? COLORS[0].value);
  const [busy, setBusy] = useState(false);
  const valid = !withName || name.trim().length > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    try {
      await onSubmit({ name: name.trim(), emoji, color });
      onClose();
    } catch (err) {
      console.warn('NewListSheet', err);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="form">
      {withName && (
        <input
          className="text-input"
          placeholder="Name der Liste"
          aria-label="Name der Liste"
          value={name}
          maxLength={60}
          autoFocus
          onChange={(e) => setName(e.target.value)}
        />
      )}
      {withStyle && (
        <>
      <div className="picker" role="radiogroup" aria-label="Emoji">
        {EMOJIS.map((em) => (
          <button
            type="button"
            key={em}
            role="radio"
            aria-checked={em === emoji}
            className={'pick' + (em === emoji ? ' selected' : '')}
            onClick={() => setEmoji(em)}
          >
            {em}
          </button>
        ))}
      </div>
      <div className="picker" role="radiogroup" aria-label="Farbe">
        {COLORS.map((c) => (
          <button
            type="button"
            key={c.value}
            role="radio"
            aria-checked={c.value === color}
            aria-label={c.name}
            className={'pick swatch' + (c.value === color ? ' selected' : '')}
            style={{ background: c.value }}
            onClick={() => setColor(c.value)}
          />
        ))}
      </div>
        </>
      )}
      <button className="btn-primary" type="submit" disabled={!valid || busy}>
        {submitLabel}
      </button>
    </form>
  );
}
