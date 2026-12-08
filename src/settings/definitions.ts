/* The settings page as data (1.3.0: the ICOR kit's settings page). Every word
 * a member reads is here, so the tests can hold it to the INKLINER rules: a
 * label of two to four words, a subline of one line (at most 70 characters),
 * an "i" of at most 240, no jargon outside Advanced, British spelling. The
 * page is drawn by page.ts; the settings tab hands Obsidian's search the same
 * rows (SettingsTab.ts). */
import { COLOR_NAMES } from '../model/highlight';
import type { PdfaSettings } from './model';
import type { SearchRow } from '../icor-kit';

/* The groups in page order: Start here first, then the viewer, and the
   folded Advanced last. */
export type SettingGroup = 'Start here' | 'Viewer' | 'Advanced';

export const SETTING_GROUPS: readonly SettingGroup[] = ['Start here', 'Viewer', 'Advanced'];

interface RowBase {
  group: SettingGroup;
  key: keyof PdfaSettings;
  /* two to four words, sentence case */
  name: string;
  /* one line, at most 70 characters: what the setting does */
  sub: string;
  /* the "i": at most 240 characters */
  info?: string;
}

export interface ToggleRow extends RowBase {
  type: 'toggle';
}

/* The colours: swatches on the page, a dropdown in the search results. */
export interface ColourRow extends RowBase {
  type: 'colour';
  options: Record<string, string>;
}

/* A folder: the kit's folder picker on the page, Obsidian's folder control
   in the search results. */
export interface FolderRow extends RowBase {
  type: 'folder';
}

export type SettingRow = ToggleRow | ColourRow | FolderRow;

export const PAGE = {
  title: 'PDF Annotation',
  lede: 'Highlight a PDF and keep a note for each.',
  icon: 'highlighter',
  links: [
    { label: 'How it works', href: 'https://myicor.com/obsidian' },
    { label: 'What\'s new', href: 'https://github.com/myICOR/icor-for-life-pdf-annotation/releases' },
  ],
  advancedSub: 'The highlights folder and logs',
} as const;

export const SETTING_ROWS: readonly SettingRow[] = [
  {
    type: 'colour',
    group: 'Start here',
    key: 'defaultColor',
    name: 'Default colour',
    sub: 'The colour of your next highlight.',
    info: 'After that, the toolbar remembers the last colour you picked.',
    options: COLOR_NAMES,
  },
  {
    type: 'toggle',
    group: 'Viewer',
    key: 'selectionToolbar',
    name: 'Toolbar on selection',
    sub: 'Colours, copy link and add note above selected text.',
    info: 'Off, the commands still work on what you have selected.',
  },
  {
    type: 'toggle',
    group: 'Viewer',
    key: 'openPanelOnPdf',
    name: 'Open highlights panel',
    sub: 'Shows your highlights beside the PDF.',
    info: 'The panel opens in the right sidebar the first time you open a PDF, and follows the PDF you are reading from then on. The ribbon icon and the button in the PDF toolbar open it at any time.',
  },
  {
    type: 'toggle',
    group: 'Viewer',
    key: 'hoverCards',
    name: 'Hover cards',
    sub: 'The first lines of the note when you rest on a highlight.',
  },
  {
    type: 'folder',
    group: 'Advanced',
    key: 'highlightsFolder',
    name: 'Use another folder',
    sub: 'Where highlight notes go, one folder per PDF.',
    info: 'By default your vault\'s structure names the highlights folder, so you never need to set it. Folders are made when the first highlight needs them; notes moved elsewhere keep working.',
  },
  {
    type: 'toggle',
    group: 'Advanced',
    key: 'debug',
    name: 'Debug logging',
    sub: 'Writes what the plugin did to the developer console. Never note text.',
  },
];

export function settingKeys(): (keyof PdfaSettings)[] {
  return SETTING_ROWS.map((r) => r.key);
}

export function rowsIn(group: SettingGroup): SettingRow[] {
  return SETTING_ROWS.filter((r) => r.group === group);
}

/* Every setting as Obsidian 1.13+'s settings search lists it (ICOR kit 1.1.4,
   searchableSettings): the page's rows, by the same name and subline, with
   the control Obsidian draws in a search result (the colours as a dropdown,
   the folder as Obsidian's folder control). */
export function searchRows(): SearchRow[] {
  return SETTING_ROWS.map((row) => ({
    name: row.name,
    sub: row.sub,
    control: row.type === 'colour' ? { type: 'dropdown', key: row.key, options: row.options } : { type: row.type, key: row.key },
  }));
}
