/* The settings tab (1.3.0, on the ICOR kit's searchableSettings since
 * 1.3.2): the ICOR kit's settings page, and Obsidian's settings search kept.
 *
 * Obsidian 1.13 and newer draw a tab from `getSettingDefinitions()` and index
 * those definitions for its search; `display()` is not called while they are
 * there. The kit's searchableSettings hands Obsidian two things: first one
 * item that draws the kit's page (page.ts) into the tab, then every setting
 * as an ordinary definition with its control, under the same name and
 * subline the page shows (definitions.ts, searchRows). In the tab the kit's
 * settings.css hides Obsidian's own rows, so the member sees the kit's page;
 * in the search results they are Obsidian's own working rows. A change is
 * applied at once through the plugin's `applySettings`. */
import { FuzzySuggestModal, Menu, Platform, PluginSettingTab, Setting, setIcon, setTooltip, Modal } from 'obsidian';
import type { App } from 'obsidian';
import type PdfAnnotationPlugin from '../main';
import { searchableSettings, useObsidian } from '../icor-kit';
import type { KitObsidian } from '../icor-kit';
import { PLUGIN_ID } from '../constants';
import { PAGE, searchRows } from './definitions';
import { drawSettingsPage } from './page';
import { normaliseSettings } from './model';

type Definitions = ReturnType<PluginSettingTab['getSettingDefinitions']>;

/* Obsidian's FuzzySuggestModal is abstract in its types; the kit sets the
   three methods it needs on the instance. */
useObsidian({ Setting, Modal, setIcon, setTooltip, Menu, Platform, FuzzySuggestModal: FuzzySuggestModal as unknown as KitObsidian['FuzzySuggestModal'] });

export class PdfaSettingsTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: PdfAnnotationPlugin) {
    super(app, plugin);
  }

  /* Obsidian 1.13 and newer: the page, and every setting beside it. */
  override getSettingDefinitions(): Definitions {
    return searchableSettings(this, { name: PAGE.title, draw: (el: HTMLElement) => this.drawPage(el), rows: searchRows() }) as Definitions;
  }

  /* The page, into the tab (never emptying it: Obsidian's rows for the search
     are there too). */
  drawPage(el: HTMLElement): void {
    drawSettingsPage(el, {
      app: this.app,
      pluginId: PLUGIN_ID,
      version: this.plugin.manifest.version,
      settings: this.plugin.settings,
      home: this.plugin.highlightsHome(),
      icon: setIcon,
      set: (key, value) => this.setControlValue(key, value),
    });
  }

  /* The highlights folder shows where notes go: the member's folder, else
     the one the vault's schema gives. */
  override getControlValue(key: string): unknown {
    if (key === 'highlightsFolder') return this.plugin.highlightsFolder();
    return (this.plugin.settings as unknown as Record<string, unknown>)[key];
  }

  override async setControlValue(key: string, value: unknown): Promise<void> {
    const next = normaliseSettings({ ...this.plugin.settings, [key]: value });
    /* The schema's folder (or an empty field) is the default: saved empty,
       so it follows the schema when the vault's folders move. */
    if (next.highlightsFolder === this.plugin.highlightsHome()) next.highlightsFolder = '';
    /* A new default colour is the next highlight's colour. */
    if (key === 'defaultColor') next.lastColor = next.defaultColor;
    this.plugin.settings = next;
    await this.plugin.saveSettings();
    this.plugin.applySettings();
  }
}
