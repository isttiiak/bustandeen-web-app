import type { TFunction } from 'i18next';
import type { CycleReport, ReportItem } from '../../utils/cycleReport.js';
import type { PdfPage } from '../../utils/pdfFile.js';
import { layoutCycleReport } from './cycleReportPages.js';
import { A4, INK, type ReportPage, type Measure, font } from './cycleReportParts.js';

/** Sharp in print (216 dpi) and still light to share. */
const SCALE = 3;

function draw(ctx: CanvasRenderingContext2D, page: ReportPage) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, A4.w, A4.h);
  for (const op of page) {
    if (op.k === 'text') {
      ctx.font = font(op);
      ctx.textAlign = op.align;
      ctx.fillStyle = op.color ?? INK;
      ctx.fillText(op.s, op.x, op.y);
    } else if (op.k === 'line') {
      ctx.strokeStyle = op.color;
      ctx.lineWidth = 0.75;
      ctx.setLineDash(op.dash ? [4, 3] : []);
      ctx.beginPath();
      ctx.moveTo(op.x1, op.y1);
      ctx.lineTo(op.x2, op.y2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (op.k === 'dot') {
      ctx.fillStyle = op.fill;
      ctx.beginPath();
      ctx.arc(op.x, op.y, op.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.roundRect(op.x, op.y, op.w, op.h, op.r);
      if (op.fill) {
        ctx.fillStyle = op.fill;
        ctx.fill();
      }
      if (op.stroke) {
        ctx.strokeStyle = op.stroke;
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
    }
  }
}

export interface RenderedReport {
  pages: PdfPage[];
  /** The same pictures, for the preview. */
  images: Blob[];
}

export async function renderCycleReport(
  report: CycleReport,
  shown: Record<ReportItem, boolean>,
  t: TFunction
): Promise<RenderedReport> {
  const canvas = document.createElement('canvas');
  canvas.width = A4.w * SCALE;
  canvas.height = A4.h * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  const measure: Measure = (s, style) => {
    ctx.font = font(style);
    return ctx.measureText(s).width;
  };

  // A canvas does not wait for web fonts: lay out once to learn the words, load, lay out again.
  const words = layoutCycleReport(report, shown, t, measure)
    .flat()
    .flatMap((op) => (op.k === 'text' ? [op] : []));
  const byFont = new Map<string, string>();
  for (const op of words) byFont.set(font(op), (byFont.get(font(op)) ?? '') + op.s);
  await Promise.allSettled([...byFont].map(([f, s]) => document.fonts.load(f, s)));

  ctx.scale(SCALE, SCALE);
  const out: RenderedReport = { pages: [], images: [] };
  for (const page of layoutCycleReport(report, shown, t, measure)) {
    draw(ctx, page);
    const image = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.92));
    if (!image) throw new Error('page not drawn');
    out.images.push(image);
    out.pages.push({
      jpeg: new Uint8Array(await image.arrayBuffer()),
      width: canvas.width,
      height: canvas.height,
      text: page.flatMap((op) => {
        if (op.k !== 'text') return [];
        const w = op.align === 'left' ? 0 : measure(op.s, op);
        return [
          {
            x: op.x - (op.align === 'center' ? w / 2 : w),
            y: op.y,
            size: op.size,
            text: op.s,
          },
        ];
      }),
    });
  }
  canvas.width = 0; // gives the memory back at once on iOS
  return out;
}
