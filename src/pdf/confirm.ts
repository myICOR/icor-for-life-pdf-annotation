/* The one question the plugin asks: delete this highlight? A Modal, never
 * window.confirm.
 *
 * INKLINER (2 Dec 2026): no filled button. Delete is a calm button that
 * says what it does in the error colour and shows its key, Cmd/Ctrl +
 * Enter; Cancel holds the focus, so a stray Enter keeps the note, and
 * Escape closes. */
import { Modal, Platform } from 'obsidian';
import type { App } from 'obsidian';

/* The key that deletes, as the button shows it. */
export const DELETE_KEY = Platform.isMacOS ? '⌘↵' : 'Ctrl ↵';

export class ConfirmDeleteModal extends Modal {
  private resolved = false;

  constructor(app: App, private readonly what: string, private readonly withImage: boolean, private readonly resolve: (yes: boolean) => void) {
    super(app);
  }

  override onOpen(): void {
    this.titleEl.setText('Delete highlight?');
    this.contentEl.createEl('p', { text: this.withImage ? `The note "${this.what}" and its cropped image go to the trash. The PDF is not changed.` : `The note "${this.what}" goes to the trash. The PDF is not changed.` });
    const row = this.contentEl.createDiv({ cls: 'icor-pdfa-confirm-buttons' });
    const del = row.createEl('button', { cls: 'icor-pdfa-btn-danger', attr: { 'aria-label': 'Delete' } });
    del.createSpan({ text: 'Delete' });
    del.createEl('kbd', { cls: 'icor-pdfa-key', text: DELETE_KEY, attr: { 'aria-hidden': 'true' } });
    del.addEventListener('click', () => this.finish(true));
    this.scope.register(['Mod'], 'Enter', (evt) => {
      evt.preventDefault();
      this.finish(true);
      return false;
    });
    const cancel = row.createEl('button', { text: 'Cancel' });
    cancel.addEventListener('click', () => this.finish(false));
    /* Obsidian focuses the modal's first button once onOpen returns, which
       is Delete; Cancel takes the focus back on the next frame, so a stray
       Enter keeps the note. */
    cancel.focus();
    window.requestAnimationFrame(() => cancel.focus());
  }

  override onClose(): void {
    this.finish(false);
  }

  private finish(yes: boolean): void {
    if (this.resolved) return;
    this.resolved = true;
    this.resolve(yes);
    this.close();
  }
}

export function confirmDelete(app: App, what: string, withImage: boolean): Promise<boolean> {
  return new Promise((resolve) => new ConfirmDeleteModal(app, what, withImage, resolve).open());
}
