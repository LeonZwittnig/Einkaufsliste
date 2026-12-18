import { useState } from 'react';
import { useToday } from '../lib/useToday';
import { formatDay, formatRange, monthGrid, parseIso, quickRange } from '../lib/dates';
import { MONTH_NAMES, nextSelection, type RangeSelection } from '../lib/range';
import type { IsoDate, QuickRangeKind } from '../lib/types';
import { Sheet } from './Sheet';

interface Props {
  from?: IsoDate;
  to?: IsoDate;
  onChange(from?: IsoDate, to?: IsoDate): void;
  onClose(): void;
}

const QUICK: { kind: QuickRangeKind; label: string }[] = [
  { kind: 'thu-wed', label: 'Do – Mi' },
  { kind: 'fri-sat', label: 'Fr – Sa' },
  { kind: 'thu-sat', label: 'Do – Sa' },
];
const HEAD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export function DateRangePicker(props: Props) {
  return (
    <Sheet open onClose={props.onClose} title="Gültigkeit">
      <Picker {...props} />
    </Sheet>
  );
}

function Picker({ from, to, onChange, onClose }: Props) {
  const today = useToday();
  const start = parseIso(from ?? today);
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const [sel, setSel] = useState<RangeSelection>(from && to ? { from, to } : {});

  const shift = (d: number) =>
    setView(({ y, m }) => {
      const n = new Date(y, m + d, 1);
      return { y: n.getFullYear(), m: n.getMonth() };
    });

  const quick = (kind: QuickRangeKind) => {
    const r = quickRange(kind, today);
    onChange(r.from, r.to);
    onClose();
  };
  const done = () => {
    onChange(sel.from, sel.to);
    onClose();
  };

  return (
    <div className="picker-body">
      <div className="quick-range" role="group" aria-label="Schnellwahl">
        {QUICK.map((q) => (
          <button key={q.kind} type="button" className="chip quick-btn" onClick={() => quick(q.kind)}>
            {q.label}
          </button>
        ))}
      </div>
      <div className="cal-nav">
        <button type="button" className="icon-btn" aria-label="Vorheriger Monat" onClick={() => shift(-1)}>
          ‹
        </button>
        <div className="cal-title" aria-live="polite">
          {MONTH_NAMES[view.m]} {view.y}
        </div>
        <button type="button" className="icon-btn" aria-label="Nächster Monat" onClick={() => shift(1)}>
          ›
        </button>
      </div>
      <div className="cal-grid cal-head" aria-hidden="true">
        {HEAD.map((h) => (
          <div key={h}>{h}</div>
        ))}
      </div>
      <div className="cal-grid" role="grid" aria-label={`${MONTH_NAMES[view.m]} ${view.y}`}>
        {monthGrid(view.y, view.m)
          .flat()
          .map((d, i) => {
            if (!d) return <div key={`e${i}`} />;
            const isFrom = d === sel.from;
            const isTo = d === sel.to;
            const inRange = !!sel.from && !!sel.to && d > sel.from && d < sel.to;
            const cls = [
              'cal-day',
              isFrom || isTo ? 'edge' : '',
              inRange ? 'in-range' : '',
              d === today ? 'today' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button
                key={d}
                type="button"
                className={cls}
                aria-label={formatDay(d)}
                aria-pressed={isFrom || isTo || inRange}
                onClick={() => setSel((s) => nextSelection(s, d))}
              >
                {parseIso(d).getDate()}
              </button>
            );
          })}
      </div>
      <div className="cal-summary">
        {sel.from && !sel.to ? `${formatDay(sel.from)} – bis wann?` : formatRange(sel.from, sel.to) || 'Kein Datum'}
      </div>
      <div className="cal-actions">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            onChange(undefined, undefined);
            onClose();
          }}
        >
          Kein Datum
        </button>
        <button type="button" className="btn-primary" disabled={!!sel.from && !sel.to} onClick={done}>
          Fertig
        </button>
      </div>
    </div>
  );
}
