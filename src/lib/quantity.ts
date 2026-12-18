export type Unit = 'Stk' | 'Pkg' | 'g' | 'kg' | 'l';

export function appendUnit(quantity: string, unit: Unit): string {
  const m = /^\s*(\d+(?:[.,]\d+)?)/.exec(quantity);
  return `${m ? m[1] : '1'} ${unit}`;
}
