/* The settings page, drawn with the ICOR kit (kit 1.1.1): the header, Start
 * here (the default colour as swatches), Viewer, and the folded Advanced last
 * (the highlights folder, debug logging). No Obsidian import: Obsidian's
 * classes reach the kit through useObsidian (the settings tab calls it), so
 * the tests draw this page in plain Node. Draws through the element (el.doc,
 * el.win), never the global document or window. */
import { advanced, docOf, folderPicker, group, header, setRow, settingsPage, toggleRow } from '../icor-kit';
import type { KitSetting } from '../icor-kit';
import { PAGE, SETTING_GROUPS, rowsIn } from './definitions';
import type { ColourRow, SettingRow } from './definitions';
import type { PdfaSettings } from './model';

export interface PageContext {
  app: object;
  pluginId: string;
  version: string;
  settings: PdfaSettings;
  /* the highlights folder the vault's structure names: the default */
  home: string;
  /* Obsidian's setIcon, for the check on the chosen swatch */
  icon?: (el: HTMLElement, id: string) => void;
  /* writes one setting, saves, and applies it */
  set: (key: keyof PdfaSettings, value: unknown) => unknown;
}

export const PAGE_CLASS = 'icor-pdfa-settings-page';
export const SWATCHES_CLASS = 'icor-pdfa-settings-swatches';

/* The default colour as swatches (P2): one button per colour, the chosen one
   pressed and marked with a check (a fill, never a ring). */
function swatches(s: KitSetting, r: ColourRow, ctx: PageContext): HTMLElement {
  const doc = docOf(s.controlEl);
  const wrap = doc.createElement('div');
  wrap.className = SWATCHES_CLASS;
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', r.name);
  s.controlEl.appendChild(wrap);
  const buttons: HTMLButtonElement[] = [];
  const press = (value: string): void => {
    for (const b of buttons) {
      const on = b.dataset.value === value;
      b.setAttribute('aria-pressed', String(on));
      b.textContent = '';
      if (on) {
        const check = doc.createElement('span');
        check.className = 'icor-pdfa-settings-check';
        b.appendChild(check);
        ctx.icon?.(check, 'check');
      }
    }
  };
  for (const [value, label] of Object.entries(r.options)) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = `icor-pdfa-swatch is-${value}`;
    b.dataset.value = value;
    b.setAttribute('aria-label', label);
    b.title = label;
    b.addEventListener('click', () => { press(value); void ctx.set(r.key, value); });
    wrap.appendChild(b);
    buttons.push(b);
  }
  press(String(ctx.settings[r.key]));
  return wrap;
}

function row(body: HTMLElement, r: SettingRow, ctx: PageContext): KitSetting {
  const base = { name: r.name, sub: r.sub, ...(r.info ? { info: r.info } : {}) };
  if (r.type === 'toggle') return toggleRow(body, { ...base, value: ctx.settings[r.key] as boolean, onChange: (v) => ctx.set(r.key, v) });
  const s = setRow(body, base);
  if (r.type === 'colour') swatches(s, r, ctx);
  else folderPicker(s, { app: ctx.app, value: (ctx.settings[r.key] as string) || ctx.home, defaultValue: ctx.home, onChange: (p) => ctx.set(r.key, p === ctx.home ? '' : p) });
  return s;
}

/* Draws the whole page into the tab's container and returns its root. */
export function drawSettingsPage(containerEl: HTMLElement, ctx: PageContext): HTMLElement {
  const page = settingsPage(containerEl, ctx.pluginId);
  page.classList.add(PAGE_CLASS);
  header(page, { title: PAGE.title, lede: PAGE.lede, icon: PAGE.icon, version: ctx.version, links: [...PAGE.links] });
  for (const name of SETTING_GROUPS.filter((g) => g !== 'Advanced')) {
    const g = group(page, { name });
    for (const r of rowsIn(name)) row(g.body, r, ctx);
  }
  const adv = advanced(page, { pluginId: ctx.pluginId, sub: PAGE.advancedSub });
  const where = group(adv.body, { name: 'Folder and logs' });
  for (const r of rowsIn('Advanced')) row(where.body, r, ctx);
  return page;
}
