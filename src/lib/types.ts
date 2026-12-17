/** "YYYY-MM-DD" in Ortszeit */
export type IsoDate = string;

export type QuickRangeKind = 'thu-wed' | 'fri-sat' | 'thu-sat';

export type Validity = 'none' | 'active' | 'expired' | 'upcoming';

export type ProductStats = Record<string, { name: string; count: number }>;
