import type { IsoDate, QuickRangeKind, Validity } from './types';

export type { IsoDate, QuickRangeKind, Validity };

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

const pad = (n: number) => String(n).padStart(2, '0');

export function toIso(d: Date): IsoDate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local midnight. Never uses new Date("YYYY-MM-DD") (UTC parsing). */
export function parseIso(d: IsoDate): Date {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day);
}

export function todayIso(now: Date = new Date()): IsoDate {
  return toIso(now);
}

function addDays(d: IsoDate, n: number): IsoDate {
  const p = parseIso(d);
  return toIso(new Date(p.getFullYear(), p.getMonth(), p.getDate() + n));
}

function dayDiff(a: IsoDate, b: IsoDate): number {
  const pa = parseIso(a);
  const pb = parseIso(b);
  return Math.round(
    (Date.UTC(pb.getFullYear(), pb.getMonth(), pb.getDate()) -
      Date.UTC(pa.getFullYear(), pa.getMonth(), pa.getDate())) / 86400000,
  );
}

export function formatDay(d: IsoDate): string {
  const p = parseIso(d);
  return `${WEEKDAYS[p.getDay()]}, ${pad(p.getDate())}.${pad(p.getMonth() + 1)}.`;
}

export function formatRange(from?: IsoDate, to?: IsoDate): string {
  if (from && to) return `${formatDay(from)} – ${formatDay(to)}`;
  if (from) return formatDay(from);
  if (to) return formatDay(to);
  return '';
}

const QUICK: Record<QuickRangeKind, { start: number; len: number }> = {
  'thu-wed': { start: 4, len: 7 },
  'fri-sat': { start: 5, len: 2 },
  'thu-sat': { start: 4, len: 3 },
};

export function quickRange(kind: QuickRangeKind, today: IsoDate): { from: IsoDate; to: IsoDate } {
  const { start, len } = QUICK[kind];
  const back = (parseIso(today).getDay() - start + 7) % 7;
  const from = back < len ? addDays(today, -back) : addDays(today, 7 - back);
  return { from, to: addDays(from, len - 1) };
}

export function validity(from: IsoDate | undefined, to: IsoDate | undefined, today: IsoDate): Validity {
  if (!from && !to) return 'none';
  if (to && to < today) return 'expired';
  if (from && from > today) return 'upcoming';
  return 'active';
}

export function startHint(from: IsoDate, today: IsoDate): string {
  const diff = dayDiff(today, from);
  if (diff <= 6) return `ab ${WEEKDAYS[parseIso(from).getDay()]}`;
  const p = parseIso(from);
  return `ab ${pad(p.getDate())}.${pad(p.getMonth() + 1)}.`;
}

/** month is 0-based. Weeks start on Monday. */
export function monthGrid(year: number, month: number): (IsoDate | null)[][] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (IsoDate | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(toIso(new Date(year, month, d)));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (IsoDate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
