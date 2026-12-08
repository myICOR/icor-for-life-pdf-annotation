/* The right-sidebar panel "PDF highlights": the highlights of the PDF in
 * the most recently active PDF tab, grouped by page, under the PDF's name
 * and "From: <note>", the document or source that holds the PDF. A row shows the
 * color, the page, the quote (three lines) or the image, and the first
 * line of the note; a click scrolls the PDF to the highlight and flashes
 * it (opening the PDF first when it is not open); the actions under the
 * row and the context menu change the color, open the note, copy the
 * link or the embed, delete. The row drags onto a canvas. */
import { ItemView, Keymap, Menu, Platform, setIcon, setTooltip } from 'obsidian';
import type { TFile, WorkspaceLeaf } from 'obsidian';
import { VIEW_TYPE } from '../constants';
import { buttonLike, markOwn } from '../dom';
import { COLOR_NAMES, HIGHLIGHT_COLORS, fromLine } from '../model/highlight';
import type { Highlight, HighlightColor } from '../model/highlight';
import type { HighlightStore, Unsubscribe } from '../store/HighlightStore';

export interface SidebarDeps {
  store: HighlightStore;
  openHighlight(h: Highlight, evt: MouseEvent | KeyboardEvent): void;
  openNote(h: Highlight): void;
  copyLink(h: Highlight): void;
  copyEmbed(h: Highlight): void;
  setColor(h: Highlight, color: HighlightColor): void;
  remove(h: Highlight): void;
  dragSource(el: HTMLElement, h: Highlight): void;
  imageUrl(h: Highlight): string | null;
  preview(h: Highlight): Promise<string>;
  /* The note that holds the PDF (a document or a source), and opening it. */
  holder(pdf: TFile): TFile | null;
  openFile(file: TFile): void;
}

export const DISPLAY_TEXT = 'PDF highlights';
/* The modifier by platform; a phone has none, so it gets the command. */
export function modifierName(): string {
  return Platform.isMacOS ? 'Cmd' : 'Ctrl';
}

/* INKLINERL (1.4.0, ICOR-59): the empty pane says it in two lines, a title
   and how to start, under a quiet line drawing; no button, nothing is owed.
   The key is named bare, in the second text colour. */
export interface EmptyPane {
  icon: string;
  title: string;
  /* The how-to line in parts; a part with `key` is drawn as a bare key. */
  how: { text?: string; key?: string }[];
}

export function emptyPane(o: { pdf: boolean; mobile: boolean; mac: boolean }): EmptyPane {
  if (!o.pdf) return { icon: 'file-text', title: 'No PDF open', how: [{ text: 'Open a PDF to see its highlights here.' }] };
  if (o.mobile) return { icon: 'file-text', title: 'No highlights yet', how: [{ text: 'Select text, or run Draw area highlight for a box.' }] };
  return { icon: 'file-text', title: 'No highlights yet', how: [{ text: 'Select text, or hold ' }, { key: o.mac ? '⌘' : 'Ctrl' }, { text: ' and drag a box.' }] };
}


export class HighlightsView extends ItemView {
  private pdf: TFile | null = null;
  private unsubscribe: Unsubscribe | null = null;
  private renderedFor: string | null = null;

  constructor(leaf: WorkspaceLeaf, private readonly deps: SidebarDeps) {
    super(leaf);
    this.navigation = false;
  }

  override getViewType(): string {
    return VIEW_TYPE;
  }

  override getDisplayText(): string {
    return DISPLAY_TEXT;
  }

  override getIcon(): string {
    return 'highlighter';
  }

  override async onOpen(): Promise<void> {
    markOwn(this.contentEl).addClass('icor-pdfa-sidebar');
    this.unsubscribe = this.deps.store.subscribe(() => this.render());
    this.render();
    return Promise.resolve();
  }

  override async onClose(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = null;
    return Promise.resolve();
  }

  /* The PDF whose highlights the view lists; null keeps the last one. */
  setPdf(file: TFile | null): void {
    if (!file || file === this.pdf) return;
    this.pdf = file;
    this.render();
  }

  currentPdf(): TFile | null {
    return this.pdf;
  }

  render(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.removeClass('icor-pdfa-sidebar--empty');
    this.renderedFor = this.pdf?.path ?? null;
    const header = contentEl.createDiv({ cls: 'icor-pdfa-sidebar-header' });
    if (!this.pdf) {
      header.setText(DISPLAY_TEXT);
      this.renderEmpty(contentEl, emptyPane({ pdf: false, mobile: Platform.isMobile, mac: Platform.isMacOS }));
      return;
    }
    header.setText(this.pdf.basename);
    const holder = this.deps.holder(this.pdf);
    if (holder) {
      const from = buttonLike(contentEl.createDiv({ cls: 'icor-pdfa-sidebar-from icor-pdfa-sidebar-sub', text: fromLine(holder.basename) }), `Open ${holder.basename}`, () => this.deps.openFile(holder));
      setTooltip(from, `Open ${holder.basename}`);
    }
    const highlights = this.deps.store.forPdf(this.pdf.path);
    if (highlights.length === 0) {
      this.renderEmpty(contentEl, emptyPane({ pdf: true, mobile: Platform.isMobile, mac: Platform.isMacOS }));
      return;
    }
    const list = contentEl.createDiv({ cls: 'icor-pdfa-list' });
    let page = 0;
    for (const h of highlights) {
      if (h.page !== page) {
        page = h.page;
        list.createDiv({ cls: 'icor-pdfa-page', text: `Page ${page}` });
      }
      this.renderRow(list, h);
    }
  }

  private renderEmpty(parent: HTMLElement, pane: EmptyPane): void {
    parent.addClass('icor-pdfa-sidebar--empty');
    const empty = parent.createDiv({ cls: 'icor-pdfa-empty' });
    const art = empty.createDiv({ cls: 'icor-pdfa-empty-art' });
    setIcon(art, pane.icon);
    art.setAttribute('aria-hidden', 'true');
    empty.createDiv({ cls: 'icor-pdfa-empty-title', text: pane.title });
    const how = empty.createDiv({ cls: 'icor-pdfa-empty-how' });
    for (const part of pane.how) {
      if (part.key) how.createEl('kbd', { cls: 'icor-pdfa-empty-key', text: part.key });
      else how.appendText(part.text ?? '');
    }
  }

  private renderRow(list: HTMLElement, h: Highlight): void {
    const row = list.createDiv({ cls: ['icor-pdfa-row', `is-${h.color}`] });
    row.setAttribute('data-icor-highlight', h.id);
    row.createSpan({ cls: 'icor-pdfa-dot' });
    const body = row.createDiv({ cls: 'icor-pdfa-row-body' });
    /* The page is the group's heading above; a row says only what it adds
       (INKLINER: one dim subline at most). */
    if (h.anchor === 'rect') body.createDiv({ cls: 'icor-pdfa-row-page', text: 'Area' });
    const url = h.anchor === 'rect' ? this.deps.imageUrl(h) : null;
    if (url) {
      /* The picture sits inside its own card, which clips it to the card's
         corners: the picture never reaches past the card (review run 3,
         #21). */
      const card = body.createDiv({ cls: 'icor-pdfa-row-thumb-card' });
      const img = card.createEl('img', { cls: 'icor-pdfa-row-thumb' });
      img.setAttribute('src', url);
      img.setAttribute('alt', h.quote || `Area on page ${h.page}`);
    }
    if (h.quote || !url) body.createDiv({ cls: 'icor-pdfa-row-quote', text: h.quote || `Area on page ${h.page}` });
    const note = body.createDiv({ cls: ['icor-pdfa-row-note', 'is-empty'] });
    void this.deps.preview(h).then((text) => {
      if (this.renderedFor !== (this.pdf?.path ?? null)) return;
      note.setText(text);
      note.toggleClass('is-empty', text.length === 0);
    });
    this.renderActions(body, h);
    setTooltip(row, Platform.isMobile ? 'Show in the PDF.' : `Show in the PDF. ${modifierName()}-click opens the note.`);
    buttonLike(row, h.quote || `Area on page ${h.page}`, (evt) => {
      if (Keymap.isModEvent(evt)) this.deps.openNote(h);
      else this.deps.openHighlight(h, evt);
    });
    row.addEventListener('contextmenu', (evt) => {
      evt.preventDefault();
      this.showMenu(h, evt);
    });
    this.deps.dragSource(row, h);
  }

  private renderActions(body: HTMLElement, h: Highlight): void {
    const actions = body.createDiv({ cls: 'icor-pdfa-row-actions' });
    /* Presses inside the actions must not open the highlight. */
    actions.addEventListener('click', (evt) => evt.stopPropagation());
    actions.addEventListener('keydown', (evt) => evt.stopPropagation());
    for (const color of HIGHLIGHT_COLORS) {
      const swatch = buttonLike(actions.createDiv({ cls: ['icor-pdfa-swatch', 'is-small', `is-${color}`] }), COLOR_NAMES[color], () => this.deps.setColor(h, color));
      swatch.toggleClass('is-selected', color === h.color);
      setTooltip(swatch, COLOR_NAMES[color]);
    }
    const button = (icon: string, label: string, onClick: () => void): void => {
      const el = buttonLike(actions.createDiv({ cls: 'clickable-icon' }), label, onClick);
      setIcon(el, icon);
      setTooltip(el, label);
    };
    button('file-text', 'Open note', () => this.deps.openNote(h));
    button('link', 'Copy highlight link', () => this.deps.copyLink(h));
    button('trash-2', 'Delete', () => this.deps.remove(h));
  }

  private showMenu(h: Highlight, evt: MouseEvent): void {
    const menu = new Menu();
    menu.addItem((item) => item.setTitle('Show in the PDF').setIcon('file-search').onClick((e) => this.deps.openHighlight(h, e instanceof MouseEvent ? e : evt)));
    menu.addItem((item) => item.setTitle('Open note').setIcon('file-text').onClick(() => this.deps.openNote(h)));
    menu.addItem((item) => item.setTitle('Copy highlight link').setIcon('link').onClick(() => this.deps.copyLink(h)));
    menu.addItem((item) => item.setTitle('Copy embed').setIcon('copy').onClick(() => this.deps.copyEmbed(h)));
    menu.addSeparator();
    for (const color of HIGHLIGHT_COLORS) {
      menu.addItem((item) => item.setTitle(COLOR_NAMES[color]).setIcon(color === h.color ? 'check' : 'circle').onClick(() => this.deps.setColor(h, color)));
    }
    menu.addSeparator();
    menu.addItem((item) => item.setTitle('Delete').setIcon('trash-2').onClick(() => this.deps.remove(h)));
    menu.showAtMouseEvent(evt);
  }
}

/* 1.5.0 (ICOR-71, spec "design - Agenda and Context sidebar"): the panel is Context's
   Highlights part for a PDF. The same drawing, into the element Context hands over:
   the part needs no leaf of its own, so the view's drawing runs on a body that has
   only what render() reads (its content element, its PDF, its deps). */
export function drawHighlightsInto(el: HTMLElement, pdf: TFile | null, deps: SidebarDeps): void {
  const body = Object.create(HighlightsView.prototype) as { contentEl: HTMLElement; pdf: TFile | null; renderedFor: string | null; deps: SidebarDeps; render(): void };
  body.contentEl = el;
  body.pdf = pdf;
  body.renderedFor = null;
  body.deps = deps;
  el.addClass('icor-pdfa-sidebar', 'icor-pdfa-sidebar--context');
  body.render();
}
