import type { IsoDate } from './types';

export const MONTH_NAMES = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

export interface RangeSelection {
  from?: IsoDate;
  to?: IsoDate;
}

/** Tipp im Kalender: erster = Von, zweiter (≥ Von) = Bis, zweiter < Von = neues Von, nach vollständigem Bereich neues Von. */
export function nextSelection(state: RangeSelection, tapped: IsoDate): RangeSelection {
  if (state.from && !state.to) {
    // ISO-Strings sind lexikographisch chronologisch (auch über den Jahreswechsel).
    return tapped >= state.from ? { from: state.from, to: tapped } : { from: tapped };
  }
  return { from: tapped };
}
