/* The highlight: one markdown note per highlight, the position and the
 * content in the frontmatter, the user's own note in the body. This module
 * is pure (no Obsidian import): it reads a frontmatter object the way the
 * metadata cache hands it over, and writes the text of a new note. The
 * field names and the body shape are the contract; see README.md, "The
 * highlight note". */

export type HighlightColor = 'yellow' | 'red' | 'orange' | 'green' | 'blue' | 'purple';

export const HIGHLIGHT_COLORS: readonly HighlightColor[] = ['yellow', 'red', 'orange', 'green', 'blue', 'purple'];

export const COLOR_NAMES: Record<HighlightColor, string> = {
  yellow: 'Yellow',
  red: 'Red',
  orange: 'Orange',
  green: 'Green',
  blue: 'Blue',
  purple: 'Purple',
};

export const DEFAULT_COLOR: HighlightColor = 'yellow';

/* `selection` anchors a text highlight through the text layer; `rect`
   anchors a drawn box. */
export type Anchor = 'selection' | 'rect';

/* A rectangle in PDF user space on one page: x0, y0, x1, y1 with x0 < x1
   and y0 < y1 (y grows upward, as in the PDF). */
export type Rect = [number, number, number, number];

/* A text selection on one page the way Obsidian's own PDF links write it:
   the `data-idx` of the text-layer span and the character offset inside
   it, at each end. */
export type TextSelection = [number, number, number, number];

export interface Highlight {
  id: string;
  notePath: string;
  /* The link target of `source_file` as written, without the brackets. */
  sourceFile: string;
  /* The link target of `document`: the note that holds the PDF (a
     document or a source), when there is one. */
  document: string | null;
  page: number;
  anchor: Anchor;
  color: HighlightColor;
  quote: string;
  selection: TextSelection | null;
  rects: Rect[];
  /* The link target of the cropped image, rect highlights only. */
  image: string | null;
  created: string;
  canvases: string[];
  linkedNotes: string[];
}

export const TYPE_FIELD = 'type';
export const NOTE_TYPE_VALUE = 'pdf-highlight';
export const CSS_CLASS_VALUE = 'icor-pdf-highlight';
export const QUOTE_BLOCK_ID = 'quote';
export const IMAGE_BLOCK_ID = 'image';

const ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
export const ID_LENGTH = 12;

/* Twelve lowercase letters and digits, stable for the life of the note. */
export function newId(random: () => number = Math.random): string {
  let out = '';
  for (let i = 0; i < ID_LENGTH; i++) out += ID_ALPHABET[Math.floor(random() * ID_ALPHABET.length) % ID_ALPHABET.length];
  return out;
}

export function isHighlightColor(v: unknown): v is HighlightColor {
  return typeof v === 'string' && (HIGHLIGHT_COLORS as readonly string[]).includes(v);
}

export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/* "[[target]]", "[[target|alias]]" or "[[target#sub|alias]]" to "target";
   a plain string is taken as the target itself. */
export function linkTarget(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (s.length === 0) return null;
  const m = /^!?\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]$/.exec(s);
  /* A target that would break the link it goes into is no target. */
  const target = (m?.[1] ?? s).trim();
  return target.length > 0 && !/[[\]|#]/.test(target) ? target : null;
}

export function wikilink(target: string): string {
  return `[[${target}]]`;
}

/* The link target for a vault path: a note loses its `.md`, every other
   file keeps its extension. */
export function targetOf(path: string): string {
  return path.endsWith('.md') ? path.slice(0, -3) : path;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFinite4(v: unknown): v is [number, number, number, number] {
  return Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
}

export function normaliseRect(r: [number, number, number, number]): Rect {
  return [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])];
}

/* `rects` and `selection` are written as one line of text since 1.2.0
   (independence audit, 2 Dec 2026): numbers inside a rectangle separated by
   commas, rectangles separated by semicolons, `"72,700.5,540,712; 72,688,
   300,700"`. Obsidian's Properties editor shows a list of lists as a type
   mismatch and can flatten it when edited; a text value it keeps as it is.
   Notes written before 1.2.0 hold the lists, and both forms are read. */
export const RECT_SEPARATOR = '; ';
export const NUMBER_SEPARATOR = ',';

/* "1,2,3,4" to [1, 2, 3, 4], or null when it is not four finite numbers. */
function quad(text: string): [number, number, number, number] | null {
  const parts = text.split(NUMBER_SEPARATOR).map((p) => p.trim());
  if (parts.length !== 4 || parts.some((p) => p === '')) return null;
  const nums = parts.map(Number);
  return isFinite4(nums) ? nums : null;
}

/* The text form of one rectangle or selection. */
export function quadText(values: readonly number[]): string {
  return values.map(num).join(NUMBER_SEPARATOR);
}

export function rectsText(rects: readonly Rect[]): string {
  return rects.map(quadText).join(RECT_SEPARATOR);
}

function readRects(v: unknown): Rect[] {
  const out: Rect[] = [];
  if (typeof v === 'string') {
    for (const part of v.split(';')) {
      const r = quad(part);
      if (r) out.push(normaliseRect(r));
    }
    return out;
  }
  if (!Array.isArray(v)) return [];
  for (const r of v) {
    /* A list flattened by an editor into strings: each "1,2,3,4" still
       reads. */
    const rect = isFinite4(r) ? r : typeof r === 'string' ? quad(r) : null;
    if (rect) out.push(normaliseRect(rect));
  }
  return out;
}

function readSelection(raw: unknown): TextSelection | null {
  const v = typeof raw === 'string' ? quad(raw) : raw;
  if (!isFinite4(v)) return null;
  if (!v.every((n) => Number.isInteger(n) && n >= 0)) return null;
  return [v[0], v[1], v[2], v[3]];
}

function readTargets(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const item of v) {
    const t = linkTarget(item);
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

function readCreated(v: unknown): string {
  if (typeof v === 'string') return v;
  if (v instanceof Date && !Number.isNaN(v.getTime())) return isoLocal(v);
  return '';
}

/* `2026-09-07T10:15:00`, local time, no milliseconds, no zone. */
export function isoLocal(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/* `2026-09-07-101500`, for a file name. */
export function stampOf(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/* Moves `rects` and `selection` of a note written before 1.2.0 from lists
   to the text form, in place, when the plugin writes that note anyway (a
   colour, the canvas fields, the document). Nothing is rewritten only for
   this. Values it cannot read are left as they are. */
export function geometryAsText(fm: Record<string, unknown>): void {
  if (Array.isArray(fm.rects)) {
    const rects = readRects(fm.rects);
    if (rects.length > 0) fm.rects = rectsText(rects);
  }
  if (Array.isArray(fm.selection)) {
    const selection = readSelection(fm.selection);
    if (selection) fm.selection = quadText(selection);
  }
}

/* The highlight a frontmatter object describes, or null when the object is
   not a highlight note or lacks what a highlight needs (the type, the id,
   the source file, the page and at least one rectangle). Anything else
   falls back to a default. */
export function readHighlight(frontmatter: unknown, notePath: string): Highlight | null {
  if (!isRecord(frontmatter)) return null;
  if (frontmatter[TYPE_FIELD] !== NOTE_TYPE_VALUE) return null;
  const id = frontmatter.highlight_id;
  /* The id lands in a CSS attribute selector; only a plain token passes. */
  if (typeof id !== 'string' || !/^[a-z0-9_-]{1,64}$/i.test(id)) return null;
  const sourceFile = linkTarget(frontmatter.source_file);
  if (!sourceFile) return null;
  const page = frontmatter.page;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 1) return null;
  const rects = readRects(frontmatter.rects);
  if (rects.length === 0) return null;
  const selection = readSelection(frontmatter.selection);
  const image = linkTarget(frontmatter.image);
  const anchor: Anchor = frontmatter.anchor === 'rect' || (frontmatter.anchor !== 'selection' && !selection) ? 'rect' : 'selection';
  return {
    id,
    notePath,
    sourceFile,
    document: linkTarget(frontmatter.document),
    page,
    anchor,
    color: isHighlightColor(frontmatter.color) ? frontmatter.color : DEFAULT_COLOR,
    quote: typeof frontmatter.quote === 'string' ? collapseWhitespace(frontmatter.quote) : '',
    selection: anchor === 'selection' ? selection : null,
    rects,
    image: anchor === 'rect' ? image : null,
    created: readCreated(frontmatter.created),
    canvases: readTargets(frontmatter.canvases),
    linkedNotes: readTargets(frontmatter.linked_notes),
  };
}

/* A YAML double-quoted scalar. */
export function yamlString(s: string): string {
  return `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\p{Cc}/gu, ' ')}"`;
}

function num(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
}

export const NOTE_HEADING = '## Note';

/* The first body line: the quote as a blockquote carrying the block id a
   canvas card points at. A rect highlight with no text in the box says
   where it is instead. */
export function quoteLine(h: Pick<Highlight, 'quote' | 'page' | 'anchor'>): string {
  const text = collapseWhitespace(h.quote) || (h.anchor === 'rect' ? `Area on page ${h.page}` : `Page ${h.page}`);
  return `> ${text} ^${QUOTE_BLOCK_ID}`;
}

/* A plain link that opens the PDF at the highlight's page in Obsidian
   itself, with or without this plugin (independence audit, 2 Dec 2026):
   core reads `#page=N` on a PDF link. The label says where it goes. */
export function pageLinkLine(h: Pick<Highlight, 'sourceFile' | 'page'>): string {
  const name = h.sourceFile.slice(h.sourceFile.lastIndexOf('/') + 1).replace(/\.pdf$/i, '');
  return `[[${h.sourceFile}#page=${h.page}|Page ${h.page} of ${name}]]`;
}

/* True for a body line that is the page link (any label). */
export function isPageLinkLine(line: string): boolean {
  return /^\[\[[^\]|]+#page=\d+(\|[^\]]*)?\]\]\s*$/.test(line.trim());
}

export function imageLine(image: string): string {
  return `![[${image}]] ^${IMAGE_BLOCK_ID}`;
}

/* The frontmatter of a highlight note, in the order README.md documents
   the fields; `document` is written only when known. */
export function buildFrontmatter(h: Highlight): string {
  const lines: string[] = ['---'];
  lines.push(`${TYPE_FIELD}: ${NOTE_TYPE_VALUE}`);
  lines.push(`highlight_id: ${h.id}`);
  lines.push(`source_file: ${yamlString(wikilink(h.sourceFile))}`);
  if (h.document) lines.push(`document: ${yamlString(wikilink(h.document))}`);
  lines.push(`page: ${h.page}`);
  lines.push(`anchor: ${h.anchor}`);
  if (h.anchor === 'selection' && h.selection) lines.push(`selection: ${yamlString(quadText(h.selection))}`);
  lines.push(`rects: ${yamlString(rectsText(h.rects))}`);
  lines.push(`color: ${h.color}`);
  lines.push(`quote: ${yamlString(collapseWhitespace(h.quote))}`);
  if (h.anchor === 'rect' && h.image) lines.push(`image: ${yamlString(wikilink(h.image))}`);
  lines.push(`created: ${h.created}`);
  lines.push(`canvases: [${h.canvases.map((t) => yamlString(wikilink(t))).join(', ')}]`);
  lines.push(`linked_notes: [${h.linkedNotes.map((t) => yamlString(wikilink(t))).join(', ')}]`);
  lines.push(`cssclasses: [${CSS_CLASS_VALUE}]`);
  lines.push('---');
  return lines.join('\n');
}

/* The body: the quote line, a blank line and the image line for a rect
   highlight, a blank line and the page link, a blank line, the Note
   heading, an empty line for the user. The blank lines keep the image and
   the link out of the blockquote: right under it, Markdown's lazy
   continuation merges them. Notes written before 0.2.1 have no blank line
   there, and notes before 1.2.0 no page link, so every reader of the body
   takes all three shapes. */
export function buildBody(h: Highlight): string {
  const lines = [quoteLine(h)];
  if (h.anchor === 'rect' && h.image) lines.push('', imageLine(h.image));
  lines.push('', pageLinkLine(h));
  lines.push('', NOTE_HEADING, '', '');
  return lines.join('\n');
}

export function buildNoteText(h: Highlight): string {
  return `${buildFrontmatter(h)}\n${buildBody(h)}`;
}

/* The body of a highlight note without its frontmatter. */
export function noteBody(text: string): string {
  const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(text);
  return m ? text.slice(m[0].length) : text;
}

/* The user's own note: the body after the Note heading, or, in a note
   without the heading, everything after the quote and image lines. */
export function annotationText(text: string): string {
  const body = noteBody(text);
  const at = body.indexOf(`\n${NOTE_HEADING}`);
  if (at >= 0) return body.slice(at + NOTE_HEADING.length + 1).trim();
  if (body.startsWith(NOTE_HEADING)) return body.slice(NOTE_HEADING.length).trim();
  return body
    .split('\n')
    .filter((l) => !/\^(quote|image)\s*$/.test(l) && !isPageLinkLine(l))
    .join('\n')
    .trim();
}

/* The first lines of the annotation, for hover cards and rows. */
export function notePreview(text: string, maxLines = 3, maxChars = 200): string {
  const lines = annotationText(text)
    .split('\n')
    .map((l) => l.replace(/^\s*(#{1,6}\s+|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+|>\s+)/, '').replace(/[*_`~]/g, '').trim())
    .filter((l) => l.length > 0);
  const out = lines.slice(0, maxLines).join(' ');
  if (out.length <= maxChars) return out;
  return `${out.slice(0, maxChars - 1).trimEnd()}…`;
}

/* The body with the quote line replaced (a color change never touches
   it; a re-anchoring would). Returns the text unchanged when there is no
   quote line to replace. */
export function replaceQuoteLine(text: string, line: string): string {
  /* `[ \t]*`, not `\s*`: under the m flag `\s*` would eat the line break. */
  const re = new RegExp(`^> .*\\^${QUOTE_BLOCK_ID}[ \\t]*$`, 'm');
  return re.test(text) ? text.replace(re, line) : text;
}

/* The index of the first line that renders as content: the first non-blank
   line after the frontmatter block, or -1 when there is none. The card
   post-processor renders the card in front of that section only. */
export function firstContentLine(text: string): number {
  const lines = text.split('\n');
  let i = 0;
  if (lines[0]?.trim() === '---') {
    i = 1;
    while (i < lines.length && lines[i]?.trim() !== '---') i++;
    i++;
  }
  for (; i < lines.length; i++) if ((lines[i] ?? '').trim().length > 0) return i;
  return -1;
}

/* The line of the section after the quote, where a rect highlight keeps its
   image: the next non-blank line after the first content line, or -1 when
   there is none. */
export function imageSectionLine(text: string): number {
  const first = firstContentLine(text);
  if (first < 0) return -1;
  const lines = text.split('\n');
  for (let i = first + 1; i < lines.length; i++) if ((lines[i] ?? '').trim().length > 0) return i;
  return -1;
}

/* The text under a drawn box on a scanned, OCR'd page often comes out
   letter-spaced ("N s a t z s t e u e r"). Runs of single characters
   separated by single spaces are joined into one word; when more than
   half of the tokens are still single characters the text is noise and
   the quote stays empty. */
export function cleanScannedQuote(text: string): string {
  const tokens = collapseWhitespace(text).split(' ').filter((t) => t.length > 0);
  if (tokens.length === 0) return '';
  const joined: string[] = [];
  let run: string[] = [];
  const flush = (): void => {
    if (run.length >= 2) joined.push(run.join(''));
    else joined.push(...run);
    run = [];
  };
  for (const t of tokens) {
    if ([...t].length === 1) run.push(t);
    else {
      flush();
      joined.push(t);
    }
  }
  flush();
  const singles = joined.filter((t) => [...t].length === 1).length;
  if (singles * 2 > joined.length) return '';
  return joined.join(' ');
}

/* The plugin names an image `<pdf slug>-p<page>-<id>.png`; only such a
   file is ever trashed with its note. */
export function isOwnImage(extension: string, basename: string, h: Pick<Highlight, 'page' | 'id'>): boolean {
  return extension === 'png' && basename.endsWith(`-p${h.page}-${h.id}`);
}

/* Top of the page first (PDF y grows upward), then left to right. */
export function compareOnPage(a: Highlight, b: Highlight): number {
  if (a.page !== b.page) return a.page - b.page;
  const ay = Math.max(...a.rects.map((r) => r[3]));
  const by = Math.max(...b.rects.map((r) => r[3]));
  if (ay !== by) return by - ay;
  const ax = Math.min(...a.rects.map((r) => r[0]));
  const bx = Math.min(...b.rects.map((r) => r[0]));
  return ax - bx;
}

/* Rectangles sorted top of the page first, for the frontmatter. */
export function sortRectsTopDown(rects: readonly Rect[]): Rect[] {
  return [...rects].sort((a, b) => b[3] - a[3] || a[0] - b[0]);
}

/* The types of note that hold a PDF in `source_file`: a `document` (a
   file you keep) or a `source` (what someone else made), each in the
   folder the schema gives its type. A highlight's `document` links to that
   note. A note's type is read through the ICOR kit (its `type` property;
   templates are not notes), never from its folder. */
export const HOLDER_TYPES: readonly string[] = ['document', 'source'];

export interface HolderCandidate {
  path: string;
  /* The note's type, as the ICOR kit reads it. */
  type: string | null;
  frontmatter: Record<string, unknown> | null | undefined;
}

/* True when a note of this type holds a PDF: a document or a source. */
export function isHolder(type: string | null | undefined): boolean {
  return typeof type === 'string' && HOLDER_TYPES.includes(type);
}

/* The path of the note that holds this PDF: a document or a source whose
   `source_file` (or, from older vaults, `digital_location`) names it.
   Documents before sources, then by path, so the answer never depends on
   the order the vault lists its files in. Null when no note holds it. */
export function holderOf(candidates: Iterable<HolderCandidate>, pdfPath: string): string | null {
  const found: { path: string; rank: number }[] = [];
  for (const c of candidates) {
    const fm = c.frontmatter;
    if (!fm || !c.type || !isHolder(c.type)) continue;
    if (!namesPdf(fm.source_file, pdfPath) && !namesPdf(fm.digital_location, pdfPath)) continue;
    found.push({ path: c.path, rank: HOLDER_TYPES.indexOf(c.type) });
  }
  found.sort((a, b) => a.rank - b.rank || a.path.localeCompare(b.path));
  return found[0]?.path ?? null;
}

/* The highlights that should link to their holder and do not yet: those
   with no `document` at all. A `document` someone set by hand stays. */
export function missingDocument(highlights: readonly Highlight[]): Highlight[] {
  return highlights.filter((h) => !h.document);
}

/* The line under the PDF's name in the sidebar: the note it belongs to. */
export function fromLine(title: string): string {
  return `From: ${title}`;
}

/* True when a note's `source_file` or `digital_location` names
   this PDF: the same vault path, or the same file name. */
export function namesPdf(value: unknown, pdfPath: string): boolean {
  const target = linkTarget(value);
  if (!target) return false;
  const name = pdfPath.slice(pdfPath.lastIndexOf('/') + 1).toLowerCase();
  const t = target.replace(/\\/g, '/').toLowerCase();
  if (t === pdfPath.toLowerCase()) return true;
  return t.slice(t.lastIndexOf('/') + 1) === name;
}
