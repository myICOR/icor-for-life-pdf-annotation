/* The canvas fields of a highlight note, from ICOR Canvases' API (suite
 * contract, 2 Dec 2026). This plugin used to carry its own copy of
 * Canvases' .canvas parser; now Canvases is the one that reads canvases,
 * and this module only turns its answers into the two fields:
 *
 *   canvases      api.canvasesFor(notePath): the canvases the note is on
 *   linked_notes  api.placementsFor(notePath): the files whose cards are
 *                 connected to one of the note's cards, either direction
 *
 * Without Canvases there is no canvas information and nothing is written:
 * the fields keep what they last held. Pure: no Obsidian import. */
import { targetOf } from '../model/highlight';

export const CANVASES_PLUGIN_ID = 'icor-for-life-canvases';

/* The part of Canvases' API this plugin uses. placementsFor is optional:
   without it `linked_notes` is left as it is. */
export interface CanvasesApi {
  canvasesFor(path: string): string[];
  placementsFor?(path: string): unknown[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/* Feature detection: an object whose canvasesFor is a function. */
export function asCanvasesApi(value: unknown): CanvasesApi | null {
  if (!isRecord(value) || typeof value.canvasesFor !== 'function') return null;
  return value as unknown as CanvasesApi;
}

function sorted(values: Iterable<string>): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

/* The file paths a note's cards connect to, read from Canvases'
   placements ({ connections: [{ other: { kind, file } }] }), without the
   note itself. Anything of another shape is skipped. */
export function connectedFiles(placements: readonly unknown[], notePath: string): string[] {
  const out: string[] = [];
  for (const placement of placements) {
    if (!isRecord(placement) || !Array.isArray(placement.connections)) continue;
    for (const connection of placement.connections) {
      if (!isRecord(connection) || !isRecord(connection.other)) continue;
      const other = connection.other;
      if (other.kind !== 'file' || typeof other.file !== 'string' || other.file === '' || other.file === notePath) continue;
      out.push(other.file);
    }
  }
  return sorted(out);
}

export interface CanvasFields {
  canvases: string[];
  linkedNotes: string[];
}

/* The two fields for one note. `previousLinked` is kept when the API has
   no placementsFor. */
export function canvasFieldsOf(api: CanvasesApi, notePath: string, previousLinked: readonly string[]): CanvasFields {
  const canvases = sorted((api.canvasesFor(notePath) ?? []).filter((p) => typeof p === 'string' && p !== ''));
  const linkedNotes = typeof api.placementsFor === 'function' ? connectedFiles(api.placementsFor(notePath) ?? [], notePath).map(targetOf) : [...previousLinked];
  return { canvases, linkedNotes };
}

/* Whether Canvases' index has caught up with Obsidian's own: every canvas
   the metadata cache says links to a highlight note must be among the
   canvases Canvases names for it. Right after startup, or right after a
   canvas changed, Canvases may still be reading; a pass then would write
   empty fields into every note, so it waits instead. */
export function indexAgrees(
  resolvedLinks: Record<string, Record<string, number>>,
  notePaths: ReadonlySet<string>,
  canvasesFor: (path: string) => string[],
): boolean {
  for (const [source, targets] of Object.entries(resolvedLinks)) {
    if (!source.endsWith('.canvas')) continue;
    for (const target of Object.keys(targets)) {
      if (notePaths.has(target) && !canvasesFor(target).includes(source)) return false;
    }
  }
  return true;
}
