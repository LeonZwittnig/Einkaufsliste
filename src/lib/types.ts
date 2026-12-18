/** "YYYY-MM-DD" in Ortszeit */
export type IsoDate = string;

export type QuickRangeKind = 'thu-wed' | 'fri-sat' | 'thu-sat';

export type Validity = 'none' | 'active' | 'expired' | 'upcoming';

export type ProductStats = Record<string, { name: string; count: number }>;

export interface Item {
  id: string;
  product: string;
  store?: string;
  quantity?: string;
  price?: string;
  note?: string;
  validFrom?: IsoDate;
  validTo?: IsoDate;
  starred: boolean;
  checked: boolean;
  /** ms */
  createdAt: number;
  /** ms */
  checkedAt?: number;
}

export type SortMode = 'order' | 'store' | 'expiry';

export interface Section {
  title: string | null;
  items: Item[];
}

export interface ShoppingList {
  id: string;
  name: string;
  emoji: string;
  color: string;
  ownerId: string;
  memberIds: string[];
  inviteCode: string;
  stores: string[];
  products: ProductStats;
  /** ms */
  createdAt: number;
}
