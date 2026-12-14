# Changelog

All notable changes to ICOR PDF Annotation. Versions follow [Semantic Versioning](https://semver.org/).

## [2.0.2] - 2026-12-14

- When canvas indexing is delayed, a notice explains why links may be out of date and offers Retry.

## [2.0.1] - 2026-12-08

- ICOR kit 1.15.0: clean for the directory's source and CSS scan (Obsidian's createEl, no unnecessary type assertions, no text-decoration-color, clip-path, column-gap or :has in the settings look); nothing behaves differently
- The sidebar's empty state is a class instead of a `:has()` selector, and the colour swatches are drawn with Obsidian's createDiv, createEl and createSpan; nothing looks different

## [2.0.0] - 2026-12-08

- **The ICOR for Life 3.0 launch version.** PDF Annotation is rebuilt for the ICOR kit and the INKLINERL design, and works with inline objects in every note and the Context sidebar across the suite. Nothing in your notes, settings or data changes.

## [1.0.1] - 2026-11-30

### Changed
- The README has a section on the ICOR for Life suite: what each plugin does, where to get it, and that they work best together.

## [1.0.0] - 2026-11-30

The first public release under the PolyForm Shield License 1.0.0 (see `LICENSE`).

ICOR PDF Annotation turns a highlight or a box on a PDF into a note in the vault, with a deep link back, a card on any canvas by drag and drop, and a sidebar of every highlight in the open PDF. Part of the ICOR for Life suite.

Versions before 1.0.0 were published under earlier licences and stay under them: the MIT License from 0.2.0, and the ICOR for Life Source-Available License (Code) v1.0 before that. Their history is not part of this repository.
