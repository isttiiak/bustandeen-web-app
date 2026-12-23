import {
  LineCapStyle,
  PDFDict,
  PDFName,
  PDFOperator,
  PDFOperatorNames,
  PDFPage,
  clip,
  concatTransformationMatrix,
  endPath,
  popGraphicsState,
  pushGraphicsState,
  rgb,
} from 'pdf-lib';
import { svgPathToOperators } from 'pdf-lib/cjs/api/svgPath.js';

/**
 * The Bustandeen mark, drawn as vectors on the sadaqah receipt.
 *
 * The geometry and the "Bright" colours are a copy of
 * frontend/src/brand/brandMark.ts (the backend build cannot import the
 * frontend). receiptLogo.unit.test.js fails if the two ever differ, so a new
 * logo cannot leave the receipt behind again.
 */
export const RECEIPT_MARK = {
  /** Moves the drawing so its bounding box is centred on (256, 256). */
  offset: [-8, -4],
  stem: 'M222 356C240 306 262 254 302 204',
  crescent: 'M222.7 109.4A170 170 0 1 0 423.5 304.2A140 140 0 1 1 222.7 109.4Z',
  leaf: 'M262 270C282 238 318 224 362 234C342 270 302 284 262 270Z',
  leafWarm: 'M284 232C254 222 234 192 236 156C266 172 286 198 284 232Z',
  star: 'M336 74Q343 113 382 120Q343 127 336 166Q329 127 290 120Q329 113 336 74Z',
  spark: 'M424 184Q427 199 442 202Q427 205 424 220Q421 205 406 202Q421 199 424 184Z',
  flowers: [
    { cx: 299.9, cy: 324.2, r: 22, petal: 'a' },
    { cx: 344.9, cy: 327.4, r: 16, petal: 'b' },
  ],
  colours: {
    moon1: '#bff59a',
    moon2: '#239a6c',
    star1: '#ffe38c',
    star2: '#f5a22a',
    spark: '#ff7a4d',
    leaf: '#8fe070',
    leafWarm: '#ff8a55',
    petalA: '#ff7a4d',
    petalB: '#ff9fc6',
    flowerCentre: '#ffe38c',
  },
} as const;

const channels = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];
const colour = (hex: string) => rgb(...channels(hex));

/** Draws the mark on a `size` x `size` square whose top-left corner is (left, top), measured from the page's top. */
export const drawMark = (page: PDFPage, left: number, top: number, size: number): void => {
  const { context } = page.doc;
  // drawSvgPath below normalises the page, so its Resources dictionary is there by then.
  const shadings = context.obj({});
  const m = RECEIPT_MARK;
  const c = m.colours;
  const scale = size / 512;
  const x = left + m.offset[0] * scale;
  const y = page.getHeight() - top - m.offset[1] * scale;

  const fill = (path: string, hex: string) =>
    page.drawSvgPath(path, { x, y, scale, color: colour(hex) });
  const dot = (cx: number, cy: number, r: number, hex: string) =>
    page.drawCircle({ x: x + cx * scale, y: y - cy * scale, size: r * scale, color: colour(hex) });

  /** Fills a path with a two-colour gradient running from (x0, y0) to (x1, y1) on the 512 grid. */
  const gradient = (
    key: string,
    path: string,
    [from, to]: [string, string],
    coords: [number, number, number, number]
  ) => {
    const shading = context.register(
      context.obj({
        ShadingType: 2,
        ColorSpace: 'DeviceRGB',
        Coords: coords,
        Extend: [true, true],
        Function: { FunctionType: 2, Domain: [0, 1], C0: channels(from), C1: channels(to), N: 1 },
      })
    );
    const name = PDFName.of(key);
    shadings.set(name, shading);
    page.pushOperators(
      pushGraphicsState(),
      concatTransformationMatrix(scale, 0, 0, -scale, x, y),
      ...svgPathToOperators(path),
      clip(),
      endPath(),
      PDFOperator.of(PDFOperatorNames.ShadingFill, [name]),
      popGraphicsState()
    );
  };

  page.drawSvgPath(m.stem, {
    x,
    y,
    scale,
    borderColor: colour(c.leaf),
    borderWidth: 12,
    borderLineCap: LineCapStyle.Round,
  });
  const resources = page.node.Resources();
  if (!(resources instanceof PDFDict)) throw new Error('The receipt page has no resources');
  resources.set(PDFName.of('Shading'), shadings);

  // The gradients run across each shape's own bounding box, as in the SVG.
  gradient('MarkMoon', m.crescent, [c.moon1, c.moon2], [85.8, 109.4, 423.5, 446.1]);
  fill(m.leaf, c.leaf);
  fill(m.leafWarm, c.leafWarm);
  for (const f of m.flowers) {
    for (let k = 0; k < 5; k++) {
      const a = ((k * 72 - 90) * Math.PI) / 180;
      dot(
        f.cx + Math.cos(a) * f.r * 0.56,
        f.cy + Math.sin(a) * f.r * 0.56,
        f.r * 0.5,
        f.petal === 'a' ? c.petalA : c.petalB
      );
    }
    dot(f.cx, f.cy, f.r * 0.34, c.flowerCentre);
  }
  gradient('MarkStar', m.star, [c.star1, c.star2], [336, 74, 336, 166]);
  fill(m.spark, c.spark);
};
