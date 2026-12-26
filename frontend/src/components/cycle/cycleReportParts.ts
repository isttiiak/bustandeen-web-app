// The report's A4 pages. `layoutCycleReport` places everything as plain shapes and words
// (points, from the top left), `renderCycleReport` draws a page in the browser. It is always ink on
// white, whatever the app theme: it is made to be printed.

export const A4 = { w: 595, h: 842 };
export const M = 42;
export const W = A4.w - 2 * M;
export const BOTTOM = A4.h - 58;

export const INK = '#2a2620';
export const SOFT = '#645d51';
export const LINE = '#ddd6c8';
export const PANEL = '#f8f5ee';
export const ROSE = '#a8365f';
const SAGE = '#4c7140';
const GOLD = '#8a6420';
export const BLUE = '#3b6f86';
export const CLAY = '#9c5a30';
/** One hue, light to dark, with 1 to 3 dots so it still reads in a black and white print. */
export const FLOW = {
  light: { fill: '#f6cfdb', ink: INK, dots: 1 },
  medium: { fill: '#dc7d9f', ink: INK, dots: 2 },
  heavy: { fill: ROSE, ink: '#ffffff', dots: 3 },
} as const;
export const REGULARITY: Record<string, string> = {
  veryRegular: SAGE,
  regular: SAGE,
  somewhatVariable: GOLD,
  irregular: ROSE,
};
export const BMI: Record<string, string> = {
  bmiUnder: BLUE,
  bmiNormal: SAGE,
  bmiOver: GOLD,
  bmiObese: ROSE,
};

type Weight = 400 | 600 | 700;
export interface Style {
  size: number;
  weight?: Weight;
  color?: string;
  display?: boolean;
}
export type Op =
  | ({ k: 'text'; x: number; y: number; s: string; align: 'left' | 'center' | 'right' } & Style)
  | {
      k: 'rect';
      x: number;
      y: number;
      w: number;
      h: number;
      r: number;
      fill?: string;
      stroke?: string;
    }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; color: string; dash?: boolean }
  | { k: 'dot'; x: number; y: number; r: number; fill: string };
export type ReportPage = Op[];
export type Measure = (s: string, style: Style) => number;

export const font = (s: Style) =>
  `${s.weight ?? 400} ${s.size}px ${s.display ? "'El Messiri', " : ''}'Plus Jakarta Sans', 'Noto Sans Bengali', sans-serif`;
