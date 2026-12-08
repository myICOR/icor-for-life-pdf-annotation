# ICOR PDF Annotation

**Beta.** ICOR for Life 3.0 is in beta: it shows how the ICOR methodology works in Obsidian, and it will change as we learn. An update can bring breaking changes; before a breaking update touches your notes, ICOR for Life tells you what changes, makes a backup and waits for your OK.

**Works best with the ICOR for Life folder.** ICOR PDF Annotation is part of the ICOR for Life suite, and it is built for the free ICOR for Life folder: the scaffold with the folders, the schema, the templates and the AI instructions the plugins share. Get it at [myicor.com/obsidian](https://myicor.com/obsidian). In a vault without that folder, some features won't find what they expect, and things may not work as this README describes.

**Highlight a PDF and get a note, not a highlight.**

Select text in a PDF, pick a colour, add your thought. What you get is a real
note in your vault: the quote, and underneath it, what you made of it.

Part of the [ICOR for Life](https://myicor.com/obsidian) suite.

## What it is for

A highlight inside a PDF is a dead end. You can see it only by opening that
PDF and scrolling to it, which means you will not see it again.

A highlight that is a note can be linked, searched, collected on a Topic page
and dropped on a canvas. The difference is not the highlighting; it is that
six months later your Topic page can gather the passages from twenty PDFs
without you opening any of them.

**Add your own thought to the highlight.** A quote is someone else's sentence.
A quote with your reaction under it is your note. That one line is the whole
difference, and it costs five seconds at the only moment you will remember
why you kept it.

## Getting started

Install and enable the plugin, then open any PDF in Obsidian.

Select some text. A small toolbar appears: pick a colour, copy a link, or add
a note. That is it.

To capture a chart or a figure, hold Cmd, or Ctrl on Windows and Linux, and
drag a box around it.

## What you can do with a highlight

- **Open it from a link**, straight back to its place in the PDF.
- **Drag it onto a canvas**, where it becomes a card showing just the quote or
  the captured image.
- **See them all** in a sidebar for the open PDF, under the name of the note
  the PDF belongs to ("From: ...").
- **Find where it came from.** When a note in your vault keeps the PDF as its
  file (a document you keep, or a source: the article or paper someone else
  wrote), every highlight links to that note, so the note gathers its
  highlights. Give the note its PDF later and the highlights follow.
- **Search them** like any other note, because they are notes.
- **Open the page without the plugin.** Every highlight note carries a plain
  link, "Page 3 of ...", that opens the PDF at its page in Obsidian itself,
  even with this plugin turned off.

Every highlight is painted back over the PDF, so the document still looks
marked up when you return to it.

## What it touches

- **Creates one note per highlight** in your vault, and a PNG for a captured
  area.
- **Adds one link to your highlight notes** when a document or a source names
  their PDF later: the link to that note, and only where none was set.
- **Never writes canvas files.** Dropping a highlight on a canvas uses the
  canvas itself. Which canvases a highlight sits on comes from
  [ICOR Canvases](https://community.obsidian.md/plugins/icor-for-life-canvases)
  when it is installed; without it, that part is simply left out.
- **Never modifies the PDF.** Your original file is left exactly as it was.

**It makes no network connection and starts no process.**

## Good to know

- **Desktop and mobile.** On a phone the toolbar is the only route, since the
  PDF viewer has no context menu there.
- **Beta.** If something looks off, open an issue.

## Support

What myICOR supports: the plugin as published in a tagged release, on the
current version, installed from that release. Bugs go to this repo's issues,
security reports to the process in `SECURITY.md`.

What the community maintains: anything marked community-maintained, including
community source adapters. We review it before it is merged. We do not support
it, we cannot promise it keeps working, and it can be disabled or removed in
any release.

What is yours: your own changes, your fork, your local patch. Please reproduce
the problem on a clean install of the current release before reporting it.

## Part of the ICOR for Life suite

ICOR PDF Annotation is one of the plugins of [ICOR for Life](https://myicor.com/obsidian): your life and work in Obsidian as plain markdown, organised by ICOR (Input, Control, Output, Refine). Each plugin works on its own. Together they work best, because they share one structure for your notes, one look and one place for your AI.

- [ICOR Objects](https://github.com/myICOR/icor-for-life-objects): your notes as connected objects, each of the right type in its folder.
- [ICOR Journal](https://github.com/myICOR/icor-for-life-journal): your journal entries as a calm journal you can browse.
- [ICOR Planner](https://community.obsidian.md/plugins/icor-for-life-planner): your week on one board, with tasks, starred email and calendars.
- [ICOR Agents](https://community.obsidian.md/plugins/icor-for-life-chat): a chat panel and bots that work from your vault.
- [ICOR Connect](https://community.obsidian.md/plugins/icor-for-life-connect): your myICOR membership inside your vault.
- [ICOR Canvases](https://community.obsidian.md/plugins/icor-for-life-canvases): ink, nested canvases, and where every note sits on them.
- [ICOR Focus](https://community.obsidian.md/plugins/icor-for-life-focus): a map of where your attention goes.
- [ICOR Outliner](https://community.obsidian.md/plugins/icor-for-life-outliner): lists that behave like an outline.
- **ICOR PDF Annotation** (this plugin): highlights on a PDF as notes in your vault.
- [ICOR Scratchpad](https://community.obsidian.md/plugins/icor-for-life-scratchpad): a floating scratchpad behind a shortcut you pick.
- [ICOR SQLite Viewer](https://github.com/myICOR/icor-for-life-sqlite-viewer): the SQLite databases in your vault, read-only, with dashboards.
- [ICOR Terminal](https://community.obsidian.md/plugins/icor-for-life-terminal): a real terminal inside your vault.
- [ICOR Interface](https://community.obsidian.md/plugins/icor-for-life-interface): the vault's look in one place, drawn by the INKLINE theme.

They are made for the ICOR for Life vault, which sets up the folders, the note types and the AI they share. Get it, and learn the ICOR way, at [myicor.com/obsidian](https://myicor.com/obsidian).

## Licence

Source available, not open source: this plugin is under the [PolyForm Shield License 1.0.0](LICENSE), held by Paperless Movement, S.L. (myICOR).

In plain words:

- **Use it for anything**: privately, at work, in your business, free of charge.
- **Change it** for your own use, and share your changes with the people you help.
- **Don't build a competing product or service on it**: no plugin, app, suite, course or coaching service, free or paid, that does what ICOR for Life or myICOR does. Coaching and setting up ICOR for Life for others is part of the myICOR membership.

Versions released before 0.4.1 stay under the licence they were published with: the MIT License, and for releases before 0.2.0 the ICOR for Life Source-Available License (Code) v1.0.

The licence covers the code only. "ICOR", "ICOR for Life", "myICOR" and
"Paperless Movement" are trademarks of Paperless Movement, S.L.; a fork needs
its own plugin id and name. See `TRADEMARK.md`.

Contributions are welcome as pull requests under the same terms, the PolyForm Shield License 1.0.0, with a DCO sign-off on every commit. See `CONTRIBUTING.md`.

Bundled third-party components keep their own licences and are not under this licence; see `THIRD-PARTY-NOTICES.md`.
