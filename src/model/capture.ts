/* The picture of an area highlight. Pure: the scale, the crop and the
 * compositing order, with the canvas and pdf.js handed in, so the maths and
 * the order are tested without a browser.
 *
 * The picture is rendered from the PDF page itself at its own scale (never
 * copied from the canvases on screen, so the zoom in the viewer makes no
 * difference), into a canvas the size of the box. The box's page origin is
 * moved to the canvas origin through pdf.js's own `transform` parameter, not
 * by translating the context first: pdf.js paints the page background with
 * `fillRect(0, 0, canvas.width, canvas.height)` in the context's current
 * transform, so a translated context left that white only on the part of
 * the canvas the translation did not push off, and the rest of the picture
 * transparent (black text on a dark theme). The canvas is also filled with
 * the page colour before pdf.js draws and once more behind everything after
 * (`destination-over`), so no pixel of the picture is ever transparent. */
import type { Rect } from './highlight';
import { normaliseRect } from './highlight';
import type { Matrix } from './rects';
import { pdfRectToView, rectHeight, rectWidth } from './rects';

/* A PDF page has no colour of its own; viewers, pdf.js included, show white. */
export const AREA_BACKGROUND = '#ffffff';

/* The largest picture, in pixels, before the scale comes down to fit. */
export const AREA_MAX_PIXELS = 12_000_000;

/* Pixels per PDF unit: twice the device pixel ratio (once on a phone),
   lowered so the picture stays under `maxPixels`. */
export function areaScale(rect: Rect, devicePixelRatio: number, phone: boolean, maxPixels = AREA_MAX_PIXELS): number {
  const dpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  let scale = phone ? dpr : 2 * dpr;
  const pixels = rectWidth(rect) * rectHeight(rect) * scale * scale;
  if (pixels > maxPixels) scale *= Math.sqrt(maxPixels / pixels);
  return scale;
}

export interface AreaCrop {
  /* The canvas size in pixels. */
  width: number;
  height: number;
  /* The box in the viewport's pixels, outward to whole pixels. */
  box: Rect;
  /* For pdf.js's `transform`: the box's top left to the canvas origin. */
  transform: Matrix;
}

/* The crop of a PDF rectangle out of a page rendered with the viewport
   transform `viewport` (pdf.js `PageViewport.transform` at the render
   scale, rotation included). The box goes outward to whole pixels, so the
   canvas covers all of it, never half a pixel short on any side. */
export function areaCrop(rect: Rect, viewport: Matrix): AreaCrop {
  const view = normaliseRect(pdfRectToView(rect, viewport));
  /* Rounding noise (1673.0000001) must not add a whole pixel. */
  const snap = (n: number): number => Math.round(n * 1e6) / 1e6;
  const left = Math.floor(snap(view[0]));
  const top = Math.floor(snap(view[1]));
  const right = Math.max(left + 1, Math.ceil(snap(view[2])));
  const bottom = Math.max(top + 1, Math.ceil(snap(view[3])));
  return { width: right - left, height: bottom - top, box: [left, top, right, bottom], transform: [1, 0, 0, 1, -left, -top] };
}

/* What the compositing needs of a 2D context; a CanvasRenderingContext2D
   fits it. */
export interface CaptureContext {
  fillStyle: string | CanvasGradient | CanvasPattern;
  globalCompositeOperation: GlobalCompositeOperation;
  save(): void;
  restore(): void;
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
}

/* Paint the whole canvas with the page colour, in canvas pixels whatever
   the context's transform; `behind` paints only where nothing is opaque. */
export function fillBackground(context: CaptureContext, width: number, height: number, behind = false, color = AREA_BACKGROUND): void {
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = behind ? 'destination-over' : 'source-over';
  context.fillStyle = color;
  context.fillRect(0, 0, width, height);
  context.restore();
}

/* The page colour first, then the page (drawn by `draw` with the crop's
   transform, the context itself left untranslated), then the page colour
   again behind whatever the page left see-through. */
export async function composeArea(context: CaptureContext, crop: AreaCrop, draw: (transform: Matrix, background: string) => Promise<void>, color = AREA_BACKGROUND): Promise<void> {
  fillBackground(context, crop.width, crop.height, false, color);
  await draw(crop.transform, color);
  fillBackground(context, crop.width, crop.height, true, color);
}
