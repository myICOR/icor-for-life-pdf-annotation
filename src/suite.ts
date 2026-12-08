/* The one door to the other ICOR for Life plugins (suite contract, 2 Dec
 * 2026): `app.plugins.plugins[id].api`, feature-detected. A plugin that is
 * off, missing or older answers null, and the feature that would have used
 * it does nothing. No other file reaches another plugin. */
import type { App } from 'obsidian';
import { CANVASES_PLUGIN_ID, asCanvasesApi } from './canvas/fields';
import type { CanvasesApi } from './canvas/fields';

interface PluginHost {
  plugins?: { plugins?: Record<string, { api?: unknown } | undefined> };
}

function apiOf(app: App, id: string): unknown {
  return (app as unknown as PluginHost).plugins?.plugins?.[id]?.api;
}

/* ICOR Canvases 1.1.0 or newer, or null. */
export function canvasesApi(app: App): CanvasesApi | null {
  return asCanvasesApi(apiOf(app, CANVASES_PLUGIN_ID));
}
