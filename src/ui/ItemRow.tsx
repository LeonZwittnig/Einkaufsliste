import { useRef, useState } from 'react';
import { formatRange, startHint, validity } from '../lib/dates';
import { useToday } from '../lib/useToday';
import { clampSwipe, formatItemLine, swipeShouldDelete } from '../lib/itemline';
import type { Item } from '../lib/types';
import { IconCheck, IconStar } from './icons';

interface Props {
  item: Item;
  onOpen(item: Item): void;
  onToggleChecked(item: Item): void;
  onToggleStar(item: Item): void;
  /** Gibt optional ein Promise zurück; bei Ablehnung springt die Zeile zurück. */
  onDelete(item: Item): Promise<unknown> | void;
}

export function ItemRow({ item, onOpen, onToggleChecked, onToggleStar, onDelete }: Props) {
  const rowRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; mode: 'pending' | 'swipe' | 'scroll' } | null>(null);
  const moved = useRef(false);
  const [dx, setDx] = useState(0);
  const [settling, setSettling] = useState(false);

  const today = useToday();
  const v = validity(item.validFrom, item.validTo, today);
  const range = formatRange(item.validFrom, item.validTo);
  const upcoming = v === 'upcoming' && !item.checked;
  const hint = upcoming && item.validFrom ? startHint(item.validFrom, today) : '';
  const rangeText = [hint, range].filter(Boolean).join(' · ');

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    drag.current = { x: e.clientX, y: e.clientY, mode: 'pending' };
    moved.current = false;
    setSettling(false);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.mode === 'scroll') return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (d.mode === 'pending') {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      if (Math.abs(mx) > Math.abs(my)) {
        d.mode = 'swipe';
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } else {
        d.mode = 'scroll';
        return;
      }
    }
    moved.current = true;
    setDx(clampSwipe(mx, rowRef.current?.offsetWidth ?? 0));
  };
  const end = (e: React.PointerEvent, cancelled: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.mode !== 'swipe') return;
    const width = rowRef.current?.offsetWidth ?? 0;
    const finalDx = clampSwipe(e.clientX - d.x, width);
    setSettling(true);
    if (!cancelled && swipeShouldDelete(finalDx, width)) {
      setDx(-width);
      Promise.resolve(onDelete(item)).catch(() => {
        setSettling(true);
        setDx(0);
      });
    } else {
      setDx(0);
    }
  };

  return (
    <div className="swipe-wrap" ref={rowRef}>
      {dx < 0 && (
        <div className="swipe-bg" aria-hidden="true">
          🗑
        </div>
      )}
      <div
        className={`item-row${item.checked ? ' done' : ''}${upcoming ? ' upcoming' : ''}`}
        style={{ transform: `translateX(${dx}px)`, transition: settling ? 'transform 0.2s' : 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => end(e, false)}
        onPointerCancel={(e) => end(e, true)}
        onClick={() => {
          if (moved.current) {
            moved.current = false;
            return;
          }
          onOpen(item);
        }}
      >
        <button
          className="check"
          role="checkbox"
          aria-checked={item.checked}
          aria-label={item.checked ? 'Als offen markieren' : 'Abhaken'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleChecked(item);
          }}
        >
          <span className="check-circle">{item.checked && <IconCheck />}</span>
        </button>
        <div className="item-text">
          <div className="item-main">{formatItemLine(item)}</div>
          {(rangeText || item.note) && (
            <div className="item-sub">
              {rangeText && <span className={v === 'expired' && !item.checked ? 'expired' : ''}>{rangeText}</span>}
              {item.note && <span className="note">{item.note}</span>}
            </div>
          )}
        </div>
        <button
          className={`star${item.starred ? ' on' : ''}`}
          aria-label={item.starred ? 'Anpinnen aufheben' : 'Anpinnen'}
          aria-pressed={item.starred}
          onClick={(e) => {
            e.stopPropagation();
            onToggleStar(item);
          }}
        >
          <IconStar filled={item.starred} />
        </button>
      </div>
    </div>
  );
}
