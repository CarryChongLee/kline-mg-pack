// 【bars.ts】射击之星 10s 成片唯一 OHLC 源：同一根射击之星、两种后续（收复上影 vs 跌破实体）。
// 形态判据与 candlestick_patterns.py 一致：上影 >= 2 * 实体、下影 < 实体、上涨之后。

export type Bar = {
  o: number;
  h: number;
  l: number;
  c: number;
  role?: 'pattern' | 'up' | 'down';
};

export const LEAD: Bar[] = [
  {o: 92, h: 95, l: 91.5, c: 94.5},
  {o: 94.5, h: 97, l: 94, c: 96.5},
  {o: 96.5, h: 99, l: 96, c: 98.5},
  {o: 98.5, h: 100.5, l: 97.5, c: 99.5},
  {o: 99.5, h: 101, l: 98, c: 100},
  {o: 100, h: 101.2, l: 99.2, c: 100.5},
];

// 射击之星：实体 1.5、上影 7.0（4.7 倍）、下影 0.5，前收 100.5 > 100
export const SHOOTING_STAR: Bar = {o: 101, h: 108, l: 99, c: 99.5, role: 'pattern'};

// A：次日高开冲过上影、实体收在 105（收复上影一半以上），再下一根实体 110 越过上影顶 108
export const SEGMENT_A: Bar[] = [
  ...LEAD,
  SHOOTING_STAR,
  {o: 101.5, h: 109.5, l: 101, c: 105, role: 'up'},
  {o: 105, h: 112, l: 104.5, c: 110, role: 'up'},
];

// B：次日实体上沿 98 < 形态实体下沿 99（跌破实体下沿），继续阴线走低
export const SEGMENT_B: Bar[] = [
  ...LEAD,
  SHOOTING_STAR,
  {o: 98, h: 99, l: 92, c: 93, role: 'down'},
  {o: 93, h: 94, l: 87, c: 88, role: 'down'},
];

export const PATTERN_INDEX = 6;

export const isUp = (b: Bar): boolean => b.c >= b.o;
export const bodyTop = (b: Bar): number => Math.max(b.o, b.c);
export const bodyBottom = (b: Bar): number => Math.min(b.o, b.c);

export const PRICE_MIN = 80;
export const PRICE_MAX = 120;
export const normPrice = (p: number): number => (p - PRICE_MIN) / (PRICE_MAX - PRICE_MIN);
