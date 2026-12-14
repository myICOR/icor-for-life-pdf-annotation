/* The canvas fields of every highlight note, kept fresh: `canvases` (the
 * .canvas files the note is on) and `linked_notes` (the files whose cards
 * are connected to one of the note's cards by an edge, either direction).
 *
 * ICOR Canvases reads the canvases; this asks its API (src/canvas/fields.ts)
 * and writes a note only when the values changed, debounced. Without
 * Canvases, nothing is read and nothing is written (independence audit,
 * 2 Dec 2026: the plugin no longer carries its own copy of the parser).
 * While Canvases' index has not caught up with Obsidian's own, the pass
 * waits and tries again, so a startup pass never empties the fields. The
 * write goes through the metadata cache back into the store, which calls
 * this again, computes the same values, and writes nothing. */
import { TFile, debounce, Notice } from 'obsidian';
import type { App } from 'obsidian';
import type { Highlight } from '../model/highlight';
import type { HighlightStore } from '../store/HighlightStore';
import type { HighlightWriter } from '../store/HighlightWriter';
import { canvasesApi } from '../suite';
import { canvasFieldsOf, indexAgrees } from './fields';

export const CANVAS_EXTENSION = 'canvas';

/* Longer than Canvases' own index debounce (300 ms), so its answer is
   fresh by the time this pass asks. */
const FLUSH_MS = 1000;
const RETRY_MS = 2000;
const MAX_RETRIES = 15;

export class CanvasSync {
  private readonly flush = debounce(() => void this.run(), FLUSH_MS, true);
  private readonly retry = debounce(() => this.schedule(), RETRY_MS, true);
  private retries = 0;
  private running = false;
  private again = false;
  private disposed = false;

  constructor(
    private readonly app: App,
    private readonly store: HighlightStore,
    private readonly writer: HighlightWriter,
    private readonly log: (message: string) => void,
  ) {}

  isCanvasFile(file: unknown): file is TFile {
    return file instanceof TFile && file.extension === CANVAS_EXTENSION;
  }

  /* Something that can change a canvas field happened. */
  schedule(): void {
    if (!this.disposed) this.flush();
  }

  /* A canvas went away or moved. Canvases forgets it; this only asks
     again. */
  forget(_path: string): void {
    this.schedule();
  }

  dispose(): void {
    this.disposed = true;
    this.flush.cancel();
    this.retry.cancel();
  }

  private async run(): Promise<void> {
    if (this.disposed || !this.store.ready) return;
    if (this.running) {
      this.again = true;
      return;
    }
    this.running = true;
    try {
      await this.pass();
    } finally {
      this.running = false;
      if (this.again && !this.disposed) {
        this.again = false;
        this.schedule();
      }
    }
  }

  private async pass(): Promise<void> {
    const api = canvasesApi(this.app);
    if (!api) return;
    const highlights = this.store.all();
    if (highlights.length === 0) return;
    const notePaths = new Set(highlights.map((h) => h.notePath));
    const canvasesFor = (path: string): string[] => api.canvasesFor(path) ?? [];
    if (!indexAgrees(this.app.metadataCache.resolvedLinks, notePaths, canvasesFor)) {
      if (this.retries++ < MAX_RETRIES) this.retry();
      else if (this.retries === MAX_RETRIES + 1 && !this.disposed) {
        const message = createFragment();
        message.append('Canvas links may be out of date while Canvases finishes indexing. ');
        const retry = message.createEl('button', { text: 'Retry' });
        const notice = new Notice(message, 10000);
        retry.addEventListener('click', () => { notice.hide(); this.retries = 0; this.schedule(); });
      }
      return;
    }
    this.retries = 0;
    let written = 0;
    for (const h of highlights) {
      if (this.disposed) return;
      const fields = canvasFieldsOf(api, h.notePath, h.linkedNotes);
      if (await this.writer.setCanvasFields(h, fields.canvases, fields.linkedNotes)) written++;
    }
    if (written > 0) this.log(`canvas sync: ${written} note(s) updated`);
  }
}

export type { Highlight };
